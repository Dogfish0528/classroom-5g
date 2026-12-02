(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const theme = document.documentElement.dataset.theme;
  const isClassic = theme === 'win98';
  const sounds = isClassic ? window.Win98Sounds : window.Dark5GSounds;
  const wall = isClassic
    ? [['teal-classic','經典藍綠'],['clouds','像素天空'],['brick-pattern','復古藍灰磚牆']]
    : [['5g-cosmos','星雲地平線'],['cyber-grid','青紫賽博格線'],['minimal-dark','深灰碳纖']];
  const file = name => './assets/' + theme + '/wallpapers/' + name + '.svg';
  const icon = window.OSIcons;
  const files = [
    'my-computer','recycle-bin-empty','recycle-bin-full','notepad','paint','minesweeper',
    'cmd','display-properties','system-info','folder',isClassic ? 'start-flag' : 'start-logo',
    'shutdown','restart','tray-volume','tray-theme','dialog-info','dialog-warning','dialog-error'
  ];
  $('#preview-icons').innerHTML = files.map(name => {
    const sizes = [48,32,16].map(size => '<span><img alt="" width="' + size + '" height="' + size +
      '" src="./assets/' + theme + '/icons/' + name + '.svg">' + size + ' px</span>').join('');
    return '<figure><div class="preview-sizes">' + sizes + '</div><figcaption><code>' + name + '.svg</code></figcaption></figure>';
  }).join('');
  $('#preview-wallpapers').innerHTML = wall.map(([name,label]) => '<figure><a href="' + file(name) +
    '"><img src="' + file(name) + '" alt="' + label + '"></a><figcaption><strong>' + label +
    '</strong><code>' + name + '.svg</code></figcaption></figure>').join('');
  document.querySelectorAll('[data-preview-icon]').forEach(node => { node.outerHTML = icon(node.dataset.previewIcon); });

  const controls = { minimize:'最小化', maximize:'最大化', restore:'還原', close:'關閉' };
  function control(action, pressed = false) {
    return '<button type="button" aria-label="' + controls[action] + '" data-action="' + action +
      '"' + (pressed ? ' data-demo-state="active"' : '') + '>' + icon(action) + '</button>';
  }
  $('#preview-control-states').innerHTML = [false,true].map(pressed => '<div class="preview-control-row"><span>' +
    (pressed ? '按下' : '一般') + '</span><div class="window-controls" inert>' +
    Object.keys(controls).map(action => control(action, pressed)).join('') + '</div></div>').join('');

  const windowSample = $('#preview-window');
  const liveControls = $('#preview-controls');
  const tab = $('#preview-tab');
  liveControls.innerHTML = control('minimize') + control('maximize') + control('close');
  function showWindow(show) {
    windowSample.hidden = !show;
    tab.setAttribute('aria-pressed', String(show));
    tab.dataset.state = show ? 'active' : 'minimized';
  }
  liveControls.addEventListener('click', event => {
    const el = event.target.closest('button');
    if (!el) return;
    if (el.dataset.action === 'maximize' || el.dataset.action === 'restore') {
      const max = windowSample.dataset.max !== 'true';
      windowSample.dataset.max = String(max);
      el.outerHTML = control(max ? 'restore' : 'maximize');
      liveControls.querySelector(max ? '[data-action=restore]' : '[data-action=maximize]').focus();
    } else { showWindow(false); tab.focus(); }
  });
  tab.addEventListener('click', () => showWindow(windowSample.hidden));
  $('#preview-inactive').addEventListener('change', event => { windowSample.dataset.active = String(!event.target.checked); });
  const stage = $('.preview-stage'), select = $('#preview-wallpaper');
  select.append(...wall.map(([name,label]) => new Option(label,name)));
  const showWallpaper = () => { stage.style.backgroundImage = 'url("' + file(select.value) + '")'; };
  select.addEventListener('change', showWallpaper);
  showWallpaper();

  const start = $('#preview-start'), menu = $('#preview-menu');
  const launch = (label, glyph) => '<button type="button" data-sample-app="' + label + '">' + icon(glyph) + label + '</button>';
  const apps = launch('記事本','note') + launch('小畫家','paint') + launch('踩地雷','mine');
  const system = launch('5G 電腦','computer') + launch('外觀與主題','display') + launch('關於 5G OS','about');
  const power = launch('重新啟動','refresh') + launch('關機','power');
  menu.innerHTML = isClassic
    ? '<div class="win98-menu-brand">5G OS 98</div><div class="win98-menu-list"><div class="menu-group">' + apps + system + '</div><div class="menu-group">' + power + '</div></div>'
    : '<div class="start-menu-header">' + icon('start') + '5G 暗黑實驗室</div><div class="dark5g-menu-columns"><div>' + apps + '</div><div>' + system + '</div></div><div class="dark5g-menu-footer">' + power + '</div>';
  function showMenu(open) {
    menu.hidden = !open;
    start.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector('button').focus();
  }
  start.addEventListener('click', () => showMenu(menu.hidden));
  menu.addEventListener('click', event => {
    const selected = event.target.closest('[data-sample-app]');
    if (!selected) return;
    $('#preview-window-title').textContent = selected.dataset.sampleApp;
    showWindow(true);
    showMenu(false);
    start.focus();
  });
  document.addEventListener('pointerdown', event => {
    if (!menu.contains(event.target) && !start.contains(event.target)) showMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) { showMenu(false); start.focus(); }
  });

  const audioStatus = $('#preview-audio-status');
  let lastCue = 0;
  document.querySelectorAll('[data-cue]').forEach(button => button.addEventListener('click', async () => {
    const token = ++lastCue;
    const label = button.textContent.trim();
    try {
      const duration = await sounds.play(button.dataset.cue);
      if (token !== lastCue) return;
      audioStatus.textContent = '正在播放「' + label + '」。';
      setTimeout(() => {
        if (token === lastCue) audioStatus.textContent = '「' + label + '」播放完畢。';
      }, duration * 1000);
    } catch (error) {
      if (token === lastCue) audioStatus.textContent = error.message;
    }
  }));
  $('#preview-audio-stop').addEventListener('click', () => {
    lastCue++;
    sounds.stop();
    audioStatus.textContent = '已停止播放。';
  });
})();
