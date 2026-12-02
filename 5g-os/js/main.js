(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const icon = window.OSIcons;
  const prefix = 'classroom-5g-os:';
  const memory = new Map();
  const storage = {
    get(key, fallback) {
      try {
        const item = localStorage.getItem(prefix + key);
        return item === null ? (memory.get(key) ?? fallback) : JSON.parse(item);
      } catch { return memory.get(key) ?? fallback; }
    },
    set(key, value) {
      memory.set(key, value);
      try { localStorage.setItem(prefix + key, JSON.stringify(value)); } catch { /* Session storage fallback. */ }
    }
  };
  const themes = {
    win98: ['Win98 經典灰', '98', 'teal-classic'],
    winxp: ['WinXP Luna', 'XP', 'bliss'],
    win7: ['Win7 Aero', '7', 'harmony'],
    dark5g: ['5G 暗黑實驗室', '5G', '5g-cosmos']
  };
  // CSS variables are consumed in an external stylesheet, so resolve assets against the page.
  const assetBackground = path => `url("${new URL(path, document.baseURI).href}")`;
  const wallpapers = {
    teal: ['經典藍綠', '#008080'],
    hills: ['晴空草坡', assetBackground('./assets/wallpapers/hills.svg')],
    aurora: ['藍色極光', assetBackground('./assets/wallpapers/aurora.svg')],
    lab: ['暗夜網格', 'repeating-linear-gradient(#8bd7f318 0 1px,transparent 1px 28px),repeating-linear-gradient(90deg,#8bd7f318 0 1px,transparent 1px 28px),radial-gradient(ellipse at 75% 40%,#243975,#121c35 55%,#0c1224)'],
    dusk: ['日暮光暈', 'radial-gradient(ellipse at 64% 84%,#e9aa76,transparent 41%),linear-gradient(170deg,#202654,#83466a 63%,#281d4f)'],
    blueprint: ['藍圖格線', 'repeating-linear-gradient(#7db3d93f 0 1px,transparent 1px 27px),repeating-linear-gradient(90deg,#7db3d93f 0 1px,transparent 1px 27px),#225178']
  };
  const themedWallpapers = {
    win98: {
      'teal-classic': ['經典藍綠 · 點陣', assetBackground('./assets/win98/wallpapers/teal-classic.svg')],
      clouds: ['像素天空', assetBackground('./assets/win98/wallpapers/clouds.svg')],
      'brick-pattern': ['復古藍灰磚牆', assetBackground('./assets/win98/wallpapers/brick-pattern.svg')]
    },
    winxp: {
      bliss: ['晴空草坡 · Bliss', assetBackground('./assets/winxp/wallpapers/bliss.svg')],
      azul: ['澄藍海島 · Azul', assetBackground('./assets/winxp/wallpapers/azul.svg')],
      autumn: ['秋日楓林 · Autumn', assetBackground('./assets/winxp/wallpapers/autumn.svg')]
    },
    win7: {
      harmony: ['極光藍絲帶 · Harmony', assetBackground('./assets/win7/wallpapers/harmony.svg')],
      'aero-aurora': ['青綠極光 · Aurora', assetBackground('./assets/win7/wallpapers/aurora.svg')],
      nature: ['湖畔晨曦 · Nature', assetBackground('./assets/win7/wallpapers/nature.svg')]
    },
    dark5g: {
      '5g-cosmos': ['5G OS 星雲地平線', assetBackground('./assets/dark5g/wallpapers/5g-cosmos.svg')],
      'cyber-grid': ['青紫賽博格線', assetBackground('./assets/dark5g/wallpapers/cyber-grid.svg')],
      'minimal-dark': ['深灰碳纖', assetBackground('./assets/dark5g/wallpapers/minimal-dark.svg')]
    }
  };
  const audioPacks = { win98: window.Win98Sounds, winxp: window.XPSounds, win7: window.Win7Sounds, dark5g: window.Dark5GSounds };
  const desktop = $('#desktop');
  const surface = $('.wallpaper');
  const shortcuts = $('#desktop-icons');
  const start = $('#start-button');
  const menu = $('#start-menu');
  const context = $('#desktop-menu');
  const traySound = $('#tray-sound');
  const desktopButton = $('#show-desktop');
  const powerScreen = $('#power-screen');
  const notice = $('#notification');
  const manager = new window.OSWindowManager($('#window-space'), $('#window-tabs'));
  let theme = storage.get('theme', 'win98');
  if (!Object.hasOwn(themes, theme)) theme = 'win98';
  const legacyWallpaper = storage.get('wallpaper', 'auto');
  const savedWallpapers = {};
  for (const [id, collection] of Object.entries(themedWallpapers)) {
    const fallback = id === 'win98' || id === 'dark5g' ? legacyWallpaper : 'auto';
    const value = storage.get('wallpaper-' + id, fallback);
    savedWallpapers[id] = Object.hasOwn(collection, value) || Object.hasOwn(wallpapers, value) ? value : 'auto';
  }
  let sound = storage.get('sound', true);
  let sortOrder = storage.get('sort', 'default');
  let selected = '';
  let noticeTimer;
  const tat = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const date = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', dateStyle: 'full' });
  const dateKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year:'numeric',month:'2-digit',day:'2-digit' });

  function notify(message) {
    notice.textContent = message;
    notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.hidden = true; }, 2400);
  }

  function playSound(cue) {
    if (!sound || !navigator.userActivation?.hasBeenActive) return;
    void audioPacks[theme]?.play(cue).catch(() => { /* Audio is optional. */ });
  }

  function availableWallpapers() {
    return { ...themedWallpapers[theme], ...wallpapers };
  }
  function currentWallpaper() { return savedWallpapers[theme]; }
  function background() {
    const choice = currentWallpaper();
    return availableWallpapers()[choice === 'auto' ? themes[theme][2] : choice][1];
  }
  function updateAppearance() {
    document.documentElement.dataset.theme = theme;
    surface.style.setProperty('--wallpaper', background());
    desktopButton.hidden = theme !== 'win7';
    const layout = startMenuLayout();
    if (menu.dataset.layout !== layout) {
      icon.refresh();
      drawStartMenu(layout);
    }
    for (const button of menu.querySelectorAll('[data-theme-choice]')) {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
    }
    window.dispatchEvent(new Event('os-appearance'));
  }
  function setTheme(value) {
    if (!Object.hasOwn(themes, value)) return false;
    if (theme !== value) {
      audioPacks[theme]?.stop();
      if (theme === 'win7') manager.restoreDesktop();
    }
    theme = value;
    storage.set('theme', theme);
    updateAppearance();
    return true;
  }
  function setWallpaper(value) {
    if (value !== 'auto' && !Object.hasOwn(availableWallpapers(), value)) return;
    savedWallpapers[theme] = value;
    storage.set('wallpaper-' + theme, value);
    updateAppearance();
  }
  function open(id, audible = true) {
    if (!Object.hasOwn(apps, id)) return;
    if (audible) playSound('click');
    manager.open(id, { ...apps[id], icon: appIcon(id) });
  }
  const apps = window.OSCreateApps({
    icon, storage, themes, availableWallpapers, setTheme, setWallpaper, background, open, notify, playSound,
    getTheme: () => theme, getWallpaper: currentWallpaper, getDate: () => date.format(new Date()),
    getDayKey: () => dateKey.format(new Date()), onRecycle: () => refreshRecycle()
  });

  const preferred = ['computer', 'recycle', 'note', 'paint', 'mine', 'terminal', 'display', 'about'];
  function appIcon(id) {
    return id === 'recycle' && (storage.get('trash', [])?.length ?? 0) ? 'trashFull' : apps[id].icon;
  }
  function refreshRecycle() {
    const name = appIcon('recycle');
    for (const button of document.querySelectorAll('[data-launch="recycle"]')) {
      icon.replace(button.querySelector('.os-icon'), name);
    }
    manager.updateIcon('recycle', name);
  }
  function drawShortcuts() {
    const order = sortOrder === 'name' ? [...preferred].sort((a,b) => apps[a].title.localeCompare(apps[b].title,'zh-Hant')) : preferred;
    shortcuts.innerHTML = order.map(id => `<button type="button" class="desktop-icon" data-launch="${id}" aria-pressed="${selected === id}">${icon(appIcon(id))}<span>${apps[id].title}</span></button>`).join('');
  }
  function select(id = '') {
    selected = id;
    for (const button of shortcuts.children) button.setAttribute('aria-pressed', String(button.dataset.launch === id));
  }
  function hideMenus() {
    menu.hidden = true;
    context.hidden = true;
    start.setAttribute('aria-expanded', 'false');
  }
  function showContext(x, y) {
    hideMenus();
    context.hidden = false;
    context.style.left = Math.max(0, Math.min(x, desktop.clientWidth - context.offsetWidth)) + 'px';
    context.style.top = Math.max(0, Math.min(y, desktop.clientHeight - context.offsetHeight)) + 'px';
    context.querySelector('button').focus();
  }
  function power(mode) {
    playSound('shutdown');
    manager.closeAll();
    select();
    powerScreen.hidden = false;
    $('#power-on').hidden = true;
    $('#power-title').textContent = mode === 'restart' ? '正在重新啟動 5G OS' : '5G OS 已關機';
    $('#power-status').textContent = mode === 'restart' ? '載入桌面…' : '可以安全地關閉這個分頁。';
    if (mode === 'restart') setTimeout(() => { boot(); playSound('startup'); }, 950);
    else { $('#power-on').hidden = false; $('#power-on').focus(); }
  }
  function boot() { powerScreen.hidden = true; drawShortcuts(); open('computer', false); }

  function startMenuLayout() {
    return { win98:'win98', winxp:'luna', win7:'aero', dark5g:'dark5g' }[theme];
  }
  function drawStartMenu(layout) {
    const launchers = ids => ids.map(id => `<button type="button" data-launch="${id}">${icon(appIcon(id))}${apps[id].title}</button>`).join('');
    const themesList = `<div class="theme-shortcuts" role="group" aria-label="快速主題">${Object.entries(themes).map(([id, [label, short]]) => `<button type="button" data-theme-choice="${id}" title="${label}" aria-label="${label}">${short}</button>`).join('')}</div>`;
    const powerButtons = `<button type="button" data-system="restart">${icon('refresh')}重新啟動</button><button type="button" data-system="off">${icon('power')}關機</button>`;
    menu.dataset.layout = layout;
    if (layout === 'win98') {
      menu.innerHTML = `<div class="win98-menu-brand">5G OS 98</div><div class="win98-menu-list">
        <div class="menu-group">${launchers(preferred)}</div><div class="menu-group">${themesList}</div>
        <div class="menu-group">${powerButtons}</div></div>`;
      return;
    }
    const dark = layout === 'dark5g';
    menu.innerHTML = `<div class="start-menu-header">${icon(dark ? 'start' : 'about')}<span>${dark ? '5G 暗黑實驗室' : '5G User'}</span></div>
         <div class="${layout}-menu-columns"><div>${launchers(['note','paint','mine','terminal'])}</div><div>${launchers(['computer','recycle','display','about'])}${themesList}</div></div>
         <div class="${layout}-menu-footer">${powerButtons}</div>`;
  }
  context.innerHTML = `<button type="button" data-system="refresh">${icon('refresh')}重新整理</button><button type="button" data-launch="display">${icon('display')}切換主題</button><button type="button" data-system="sort">${icon('folder')}排列圖示</button><button type="button" data-launch="about">${icon('about')}關於 5G OS</button>`;
  start.innerHTML = icon('start') + '<span class="start-label">開始</span>';
  $('#tray-theme').innerHTML = icon('trayTheme');
  $('#clock-icon').innerHTML = icon('clock');
  $('#power-logo').innerHTML = icon('start');
  const updateSound = () => {
    traySound.innerHTML = icon(sound ? 'volume' : 'muted');
    traySound.setAttribute('aria-pressed', String(sound));
    traySound.title = sound ? '系統音效已開啟，點擊靜音' : '系統音效已靜音，點擊取消靜音';
  };
  updateSound();
  updateAppearance();
  drawShortcuts();

  start.addEventListener('click', () => {
    playSound('click');
    if (!menu.hidden) { hideMenus(); return; }
    hideMenus();
    menu.hidden = false;
    start.setAttribute('aria-expanded','true');
    menu.querySelector('button').focus();
  });
  desktop.addEventListener('contextmenu', event => {
    if (event.defaultPrevented || event.target.closest('.os-window')) return;
    event.preventDefault();
    if (event.clientX || event.clientY) showContext(event.clientX, event.clientY);
    else {
      const rect = event.target.getBoundingClientRect();
      showContext(rect.left, rect.bottom);
    }
  });
  let pointerType;
  shortcuts.addEventListener('pointerdown', event => { pointerType = event.pointerType; });
  shortcuts.addEventListener('click', event => {
    const key = event.target.closest('button')?.dataset.launch;
    if (!key) return;
    select(key);
    if (event.detail === 0 || pointerType === 'touch' || pointerType === 'pen') open(key);
  });
  shortcuts.addEventListener('dblclick', event => {
    const key = event.target.closest('button')?.dataset.launch;
    if (key) open(key);
  });
  for (const panel of [menu, context]) panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { launch, themeChoice, system } = button.dataset;
    hideMenus();
    if (launch) open(launch);
    if (themeChoice) { setTheme(themeChoice); start.focus(); }
    if (system === 'off' || system === 'restart') power(system);
    if (system === 'refresh') { select(); drawShortcuts(); notify('桌面已重新整理'); }
    if (system === 'sort') {
      sortOrder = sortOrder === 'name' ? 'default' : 'name';
      storage.set('sort', sortOrder);
      drawShortcuts();
      notify(sortOrder === 'name' ? '已依名稱排列' : '已恢復預設順序');
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.popup, #start-button')) hideMenus();
    if (event.target === desktop || event.target === surface) select();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (!menu.hidden || !context.hidden)) { hideMenus(); start.focus(); }
    if (event.key === 'F10' && event.shiftKey && event.target.closest('.desktop-icon')) {
      event.preventDefault();
      const rect = event.target.getBoundingClientRect();
      showContext(rect.right, rect.top);
    }
  });
  $('#tray-theme').addEventListener('click', () => {
    const order = Object.keys(themes);
    setTheme(order[(order.indexOf(theme) + 1) % order.length]);
    notify(themes[theme][0]);
  });
  desktopButton.addEventListener('click', () => { playSound('click'); manager.toggleDesktop(); });
  manager.space.addEventListener('os-desktop-state', () => {
    desktopButton.setAttribute('aria-pressed', String(Boolean(manager.desktopSnapshot)));
  });
  traySound.addEventListener('click', () => {
    sound = !sound;
    storage.set('sound', sound);
    updateSound();
    if (!sound) audioPacks[theme]?.stop();
    else playSound('click');
  });
  $('#power-on').addEventListener('click', () => {
    playSound('startup');
    boot();
  });
  function clock() {
    const now = new Date(), time = $('#clock');
    time.textContent = tat.format(now);
    time.dateTime = now.toISOString();
    time.title = date.format(now);
  }
  clock();
  setInterval(clock, 1000);
  new ResizeObserver(entries => {
    document.documentElement.style.setProperty('--task-size', entries[0].target.offsetHeight + 'px');
  }).observe($('.taskbar'));
  boot();
})();
