(() => {
  'use strict';

  const icon = window.OSIcons;
  const bounded = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));
  const control = (action, label, symbol = action) => '<button type="button" data-action="' + action +
    '" data-control-glyph="' + symbol + '" title="' + label + '" aria-label="' + label + '">' + icon(symbol) + '</button>';

  class WindowManager {
    constructor(space, tabs) {
      this.space = space;
      this.tabs = tabs;
      this.windows = new Map();
      this.active = null;
      this.desktopSnapshot = null;
      this.z = 1;
      new ResizeObserver(() => this.windows.forEach(record => this.applyRect(record))).observe(space);
    }

    clamp(rect) {
      const availableWidth = this.space.clientWidth, availableHeight = this.space.clientHeight;
      const width = bounded(rect.width, Math.min(285, availableWidth), availableWidth);
      const height = bounded(rect.height, Math.min(175, availableHeight), availableHeight);
      return { width, height, x: bounded(rect.x, 0, availableWidth - width), y: bounded(rect.y, 0, availableHeight - height) };
    }

    applyRect(record) {
      const r = record.maximized
        ? { x: 0, y: 0, width: this.space.clientWidth, height: this.space.clientHeight }
        : this.clamp(record.rect);
      Object.assign(record.element.style, { left: r.x + 'px', top: r.y + 'px', width: r.width + 'px', height: r.height + 'px' });
    }

    updateStates() {
      for (const record of this.windows.values()) {
        const focused = record === this.active;
        record.element.dataset.active = String(focused);
        record.element.dataset.max = String(record.maximized);
        record.element.hidden = record.minimized;
        record.tab.dataset.state = record.minimized ? 'minimized' : focused ? 'active' : 'open';
        record.tab.setAttribute('aria-pressed', String(focused));
      }
    }

    focus(record, keyboard = false) {
      this.restoreDesktop();
      record.minimized = false;
      if (this.active !== record) record.element.style.zIndex = String(++this.z);
      this.active = record;
      this.updateStates();
      if (keyboard) record.element.focus({ preventScroll: true });
    }

    focusTop() {
      const rest = [...this.windows.values()].filter(record => !record.minimized)
        .sort((a, b) => Number(b.element.style.zIndex) - Number(a.element.style.zIndex));
      this.active = rest[0] ?? null;
      this.updateStates();
    }

    minimize(record, keyboard = false) {
      record.minimized = true;
      this.focusTop();
      if (keyboard) record.tab.focus({ preventScroll: true });
    }

    maximize(record) {
      record.maximized = !record.maximized;
      const label = record.maximized ? '還原視窗' : '最大化';
      const toggle = record.element.querySelector('[data-action="maximize"]');
      toggle.title = label;
      toggle.setAttribute('aria-label', label);
      const symbol = record.maximized ? 'restore' : 'maximize';
      toggle.dataset.controlGlyph = symbol;
      toggle.innerHTML = icon(symbol);
      this.applyRect(record);
      this.updateStates();
    }

    close(record, keyboard = false) {
      record.dispose?.();
      record.element.remove();
      record.tab.remove();
      this.windows.delete(record.id);
      this.focusTop();
      if (keyboard) this.active?.element.focus({ preventScroll: true });
    }

    closeAll() {
      this.desktopSnapshot = null;
      [...this.windows.values()].forEach(record => this.close(record));
      this.space.dispatchEvent(new Event('os-desktop-state'));
    }

    toggleDesktop() {
      if (this.desktopSnapshot) {
        this.restoreDesktop();
        return;
      }
      const visible = [...this.windows.values()].filter(record => !record.minimized);
      if (!visible.length) return;
      this.desktopSnapshot = visible;
      for (const record of visible) record.minimized = true;
      this.active = null;
      this.updateStates();
      this.space.dispatchEvent(new Event('os-desktop-state'));
    }

    restoreDesktop() {
      const snapshot = this.desktopSnapshot;
      if (!snapshot) return;
      this.desktopSnapshot = null;
      for (const record of snapshot) {
        if (this.windows.get(record.id) === record) record.minimized = false;
      }
      this.focusTop();
      this.space.dispatchEvent(new Event('os-desktop-state'));
    }

    updateIcon(id, name) {
      const record = this.windows.get(id);
      if (!record) return;
      for (const image of [record.element.querySelector('.titlebar > .os-icon'), record.tab.querySelector('.os-icon')]) {
        icon.replace(image, name);
      }
    }

    bindDrag(record, handle, resize) {
      let drag = null;
      handle.addEventListener('pointerdown', event => {
        if (event.button !== 0 || event.target.closest('.window-controls') || record.maximized) return;
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, original: this.clamp(record.rect) };
        handle.setPointerCapture(event.pointerId);
      });
      handle.addEventListener('pointermove', event => {
        if (!drag || drag.id !== event.pointerId) return;
        const { original } = drag;
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        let next;
        if (resize) next = { ...original, width: original.width + dx, height: original.height + dy };
        else next = { ...original, x: original.x + dx, y: original.y + dy };
        record.rect = this.clamp(next);
        this.applyRect(record);
      });
      handle.addEventListener('lostpointercapture', () => { drag = null; });
    }

    open(id, app) {
      if (this.windows.has(id)) {
        this.focus(this.windows.get(id), true);
        return;
      }
      const element = document.createElement('section');
      element.className = 'os-window';
      element.dataset.app = id;
      element.tabIndex = -1;
      element.setAttribute('aria-labelledby', 'title-' + id);
      element.innerHTML = '<header class="titlebar">' + icon(app.icon) + '<h2 class="window-title" id="title-' + id + '"></h2>' +
        '<div class="window-controls">' + control('minimize', '最小化') + control('maximize', '最大化') + control('close', '關閉視窗') +
        '</div></header><div class="window-app"></div><button class="window-sash" type="button" aria-label="調整視窗大小，可用方向鍵">' + icon('resize') + '</button>';
      element.querySelector('.window-title').textContent = app.title;
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'task-tab';
      tab.title = app.title;
      tab.innerHTML = icon(app.icon) + '<span></span>';
      tab.querySelector('span').textContent = app.title;

      const availableWidth = this.space.clientWidth, availableHeight = this.space.clientHeight;
      const slim = availableWidth < 660;
      const width = Math.min(app.width || 575, availableWidth - (slim ? 12 : 35));
      const height = Math.min(app.height || 430, availableHeight - (slim ? 16 : 46));
      const offset = Math.min(100, this.windows.size * 24);
      const record = { id, element, tab, maximized: false, minimized: false,
        rect: this.clamp({ x: slim ? 6 : (availableWidth > 940 ? (availableWidth - width) * .46 : 118) + offset,
          y: slim ? 8 + this.windows.size * 5 : 55 + offset, width, height }) };
      this.windows.set(id, record);
      this.space.append(element);
      this.tabs.append(tab);
      this.applyRect(record);
      this.focus(record);

      const titlebar = element.querySelector('.titlebar');
      const sash = element.querySelector('.window-sash');
      this.bindDrag(record, titlebar, false);
      this.bindDrag(record, sash, true);
      titlebar.addEventListener('dblclick', event => { if (!event.target.closest('.window-controls')) this.maximize(record); });
      element.addEventListener('pointerdown', () => this.focus(record));
      element.addEventListener('focusin', () => this.focus(record));
      element.addEventListener('click', event => {
        const action = event.target.closest('.window-controls button')?.dataset.action;
        if (action === 'close') this.close(record, event.detail === 0);
        if (action === 'minimize') this.minimize(record, event.detail === 0);
        if (action === 'maximize') this.maximize(record);
      });
      sash.addEventListener('keydown', event => {
        const delta = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[event.key];
        if (!delta || record.maximized) return;
        event.preventDefault();
        const r = this.clamp(record.rect);
        record.rect = this.clamp({ ...r, width: r.width + delta[0], height: r.height + delta[1] });
        this.applyRect(record);
      });
      tab.addEventListener('click', event => {
        if (this.active === record && !record.minimized) this.minimize(record);
        else this.focus(record, event.detail === 0);
      });
      record.dispose = app.mount(element.querySelector('.window-app'));
      element.focus({ preventScroll: true });
    }
  }

  window.OSWindowManager = WindowManager;
})();
