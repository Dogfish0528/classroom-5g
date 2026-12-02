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
    win98: ['Win98 經典灰', '98', 'teal'],
    winxp: ['WinXP Luna', 'XP', 'hills'],
    win7: ['Win7 Aero', '7', 'aurora'],
    dark5g: ['5G 暗黑實驗室', '5G', 'lab']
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
  const desktop = $('#desktop');
  const surface = $('.wallpaper');
  const shortcuts = $('#desktop-icons');
  const start = $('#start-button');
  const menu = $('#start-menu');
  const context = $('#desktop-menu');
  const traySound = $('#tray-sound');
  const powerScreen = $('#power-screen');
  const notice = $('#notification');
  const manager = new window.OSWindowManager($('#window-space'), $('#window-tabs'));
  let theme = storage.get('theme', 'win98');
  if (!Object.hasOwn(themes, theme)) theme = 'win98';
  let wallpaper = storage.get('wallpaper', 'auto');
  if (wallpaper !== 'auto' && !Object.hasOwn(wallpapers, wallpaper)) wallpaper = 'auto';
  let sound = storage.get('sound', true);
  let sortOrder = storage.get('sort', 'default');
  let selected = '';
  let noticeTimer, audio;
  const tat = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const date = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', dateStyle: 'full' });
  const dateKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year:'numeric',month:'2-digit',day:'2-digit' });

  function notify(message) {
    notice.textContent = message;
    notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.hidden = true; }, 2400);
  }

  function beep() {
    if (!sound || !window.AudioContext) return;
    try {
      audio ||= new AudioContext();
      if (audio.state === 'suspended') void audio.resume().catch(() => {});
      const oscillator = audio.createOscillator(), volume = audio.createGain();
      volume.gain.setValueAtTime(.055, audio.currentTime);
      volume.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .16);
      oscillator.frequency.setValueAtTime(520, audio.currentTime);
      oscillator.frequency.setValueAtTime(680, audio.currentTime + .08);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + .17);
    } catch { /* Optional system sound. */ }
  }

  function background() { return wallpapers[wallpaper === 'auto' ? themes[theme][2] : wallpaper][1]; }
  function updateAppearance() {
    document.documentElement.dataset.theme = theme;
    surface.style.setProperty('--wallpaper', background());
    surface.style.setProperty('--os-illustration', assetBackground('./assets/os.svg'));
    for (const button of menu.querySelectorAll('[data-theme-choice]')) {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
    }
    window.dispatchEvent(new Event('os-appearance'));
  }
  function setTheme(value) {
    if (!Object.hasOwn(themes, value)) return false;
    theme = value;
    storage.set('theme', theme);
    updateAppearance();
    return true;
  }
  function setWallpaper(value) {
    if (value !== 'auto' && !Object.hasOwn(wallpapers, value)) return;
    wallpaper = value;
    storage.set('wallpaper', value);
    updateAppearance();
  }
  function open(id) {
    if (Object.hasOwn(apps, id)) manager.open(id, apps[id]);
  }
  const apps = window.OSCreateApps({
    icon, storage, themes, wallpapers, setTheme, setWallpaper, background, open, notify,
    getTheme: () => theme, getWallpaper: () => wallpaper, getDate: () => date.format(new Date()),
    getDayKey: () => dateKey.format(new Date()), onRecycle: () => refreshRecycle()
  });

  const preferred = ['computer', 'recycle', 'note', 'paint', 'mine', 'terminal', 'display', 'about'];
  function appIcon(id) {
    return id === 'recycle' && (storage.get('trash', [])?.length ?? 0) ? 'trashFull' : apps[id].icon;
  }
  function refreshRecycle() {
    for (const button of document.querySelectorAll('[data-launch="recycle"]')) {
      button.querySelector('svg')?.remove();
      button.insertAdjacentHTML('afterbegin', icon(appIcon('recycle')));
    }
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
    manager.closeAll();
    select();
    powerScreen.hidden = false;
    $('#power-on').hidden = true;
    $('#power-title').textContent = mode === 'restart' ? '正在重新啟動 5G OS' : '5G OS 已關機';
    $('#power-status').textContent = mode === 'restart' ? '載入桌面…' : '可以安全地關閉這個分頁。';
    if (mode === 'restart') setTimeout(boot, 900);
    else { $('#power-on').hidden = false; $('#power-on').focus(); }
  }
  function boot() { powerScreen.hidden = true; drawShortcuts(); open('computer'); }

  menu.innerHTML = `<div class="start-menu-header">${icon('start')}<span>5G OS</span></div>
    <div class="menu-group">${preferred.map(id => `<button type="button" data-launch="${id}">${icon(appIcon(id))}${apps[id].title}</button>`).join('')}</div>
    <div class="menu-group theme-shortcuts" aria-label="快速主題">${Object.entries(themes).map(([id, [label, short]]) => `<button type="button" data-theme-choice="${id}" title="${label}" aria-label="${label}">${short}</button>`).join('')}</div>
    <div class="menu-group"><button type="button" data-system="restart">${icon('refresh')}重新啟動</button><button type="button" data-system="off">${icon('power')}關機</button></div>`;
  context.innerHTML = `<button type="button" data-system="refresh">${icon('refresh')}重新整理</button><button type="button" data-launch="display">${icon('display')}切換主題</button><button type="button" data-system="sort">${icon('folder')}排列圖示</button><button type="button" data-launch="about">${icon('about')}關於 5G OS</button>`;
  start.innerHTML = icon('start') + '開始';
  $('#tray-theme').innerHTML = icon('display');
  $('#clock-icon').innerHTML = icon('clock');
  $('#power-logo').innerHTML = icon('start');
  const updateSound = () => {
    traySound.innerHTML = icon(sound ? 'volume' : 'muted');
    traySound.setAttribute('aria-pressed', String(sound));
  };
  updateSound();
  updateAppearance();
  drawShortcuts();

  start.addEventListener('click', () => {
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
    if (themeChoice) setTheme(themeChoice);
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
  traySound.addEventListener('click', () => { sound = !sound; storage.set('sound', sound); updateSound(); beep(); });
  $('#power-on').addEventListener('click', () => { beep(); boot(); });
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
