(() => {
  'use strict';

  const art = {
    computer: '<path d="M6 7h34v25H6z" fill="#24384b"/><path d="M8 6h30v23H8z" fill="#e4e7de" stroke="#353e58" stroke-width="2"/><path d="M11 9h24v17H11z" fill="#15355f"/><path d="M12 10h19l-8 15H12z" fill="#358cb4"/><path d="m20 31-2 5h11l-2-5" fill="#818c8e"/><path d="M13 36h22l6 5H7z" fill="#c2cacf" stroke="#4e5c77" stroke-width="2"/><path d="M13 39h15" stroke="#fff"/><circle cx="35" cy="28" r="1.1" fill="#51b168"/>',
    trash: '<path d="m13 14 3 26 7 3 12-4 3-25" fill="#a6d2df" stroke="#3e607a" stroke-width="2"/><path d="m18 17 2 22 5 2V18zm13 0-1 23 3-1 2-23" fill="#d9eef2"/><path d="M20 14c-8 0-10-2-9-5 0-3 30-3 30 1 0 4-16 7-21 4z" fill="#e7f4f4" stroke="#3e607a" stroke-width="2"/><path d="m22 24 3-4 4 2m-8 4-1 5 5 2m4-9 4 5-3 4" fill="none" stroke="#20806d" stroke-width="2"/>',
    trashFull: '<path d="m16 15-3-8 10-3 4 9m1 0 3-8 8 3-4 8" fill="#ffebaa" stroke="#6d5d5d" stroke-width="2"/><path d="m12 15 4 25 8 3 12-4 3-24z" fill="#96c8d8" stroke="#3e607a" stroke-width="2"/><path d="m18 20 2 18 5 2V19zm14-1-2 21 4-2 2-20" fill="#e5f4f4"/><path d="M11 15c0-4 30-4 30 0s-30 6-30 0z" fill="#e3f2f3" stroke="#3e607a" stroke-width="2"/><path d="m22 27 4-4 5 4m-10 3 3 5h5m3-7 1 4-3 3" fill="none" stroke="#20806d" stroke-width="2"/>',
    note: '<path d="M11 6h25v36H11z" fill="#586576" transform="translate(3 1)"/><path d="M9 5h26v36H9z" fill="#fff5d2" stroke="#68685f" stroke-width="2"/><path d="M9 6h26v7H9z" fill="#91b6e8"/><path d="M14 4v6m6-6v6m6-6v6m6-6v6M14 18h17m-17 5h17m-17 5h10m-10 5h9" stroke="#667f9b" stroke-width="1.8"/><path d="m37 16 5 4-14 16-6 2 1-6z" fill="#f4a744" stroke="#655140" stroke-width="1.5"/><path d="m37 16 3-3 5 4-3 3z" fill="#ed799b"/>',
    paint: '<path d="M7 24C4 13 16 5 30 7c12 1 17 13 11 20-3 4-11 1-12 5-1 3 4 5 2 9C25 47 10 38 7 24z" fill="#f0d99f" stroke="#8a6043" stroke-width="2"/><path d="M10 24C6 19 13 11 19 11" fill="none" stroke="#fff2cc" stroke-width="2"/><circle cx="15" cy="22" r="4" fill="#e65c6d"/><circle cx="23" cy="15" r="4" fill="#f6a83e"/><circle cx="33" cy="17" r="4" fill="#30a776"/><circle cx="18" cy="33" r="3.5" fill="#578ed2"/><path d="m23 34 16-26 4 3-16 26z" fill="#96674e" stroke="#603b33"/><path d="M23 33c-5 1-6 6-5 10l9-5-1-4z" fill="#403659"/>',
    mine: '<rect x="4" y="4" width="40" height="40" rx="6" fill="#a8adb5" stroke="#3a4c5f" stroke-width="2"/><path d="M9 9h12v12H9zm18 0h12v12H27zM9 27h12v12H9zm18 0h12v12H27z" fill="#f3f5ef"/><path d="M15 12v6m-1 0h4m12 13 3-2 3 3-6 5h7" fill="none" stroke="#355cbd" stroke-width="2"/><path d="M31 10v10" stroke="#353f57" stroke-width="2"/><path d="m32 10 7 4-7 2z" fill="#e85451"/><circle cx="15" cy="33" r="4" fill="#303041"/><path d="M15 27v12m-6-6h12m-10-4 8 8m0-8-8 8" stroke="#303041" stroke-width="1.6"/><circle cx="14" cy="32" r="1.1" fill="#fff"/>',
    terminal: '<rect x="5" y="8" width="38" height="32" rx="3" fill="#1a2737" stroke="#536478" stroke-width="2"/><path d="M7 11h34v6H7z" fill="#86a8bb"/><path d="m12 23 6 4-6 4m10 1h9" fill="none" stroke="#a2f39a" stroke-width="2.8"/><circle cx="35" cy="14" r="1.4" fill="#ffe191"/><circle cx="39" cy="14" r="1.4" fill="#d86d6f"/>',
    display: '<path d="M5 7h38v26H5z" fill="#63748d" stroke="#334959" stroke-width="2"/><path d="M8 10h32v20H8z" fill="#abd4f9"/><path d="M8 22c7-9 12-7 18-5s8-5 14-2v15H8" fill="#62ae91"/><path d="M8 26c14-10 23 1 32-7v11H8" fill="#3670b2"/><path d="m21 33-2 5h10l-2-5m-12 5h18v4H15z" fill="#bac4cd" stroke="#687784"/><circle cx="34" cy="19" r="7.5" fill="#ffd277" stroke="#534c4b" stroke-width="2"/><path d="M34 15v8m-4-4h8" stroke="#846750" stroke-width="2"/>',
    folder: '<path d="M4 10h14l5 6h21v23H4z" fill="#c88228" stroke="#694725" stroke-width="2"/><path d="M5 13h12l5 6h20v4H5z" fill="#ffe19a"/><path d="M8 20h38l-5 20H4z" fill="#f6b84f" stroke="#a45922" stroke-width="2"/><path d="M9 22h33l-2 6H8z" fill="#ffe0a1"/>',
    start: '<rect x="3" y="3" width="42" height="42" rx="8" fill="#16345f" stroke="#92deed" stroke-width="2"/><ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(-30 24 24)" fill="none" stroke="#81e5df" stroke-width="2"/><path d="m24 9 3.5 11.5L39 24l-11.5 3.5L24 39l-3.5-11.5L9 24l11.5-3.5z" fill="#ffdf78"/><circle cx="38" cy="14" r="3" fill="#fff5dc"/>',
    about: '<path d="M8 6h31v35H8z" fill="#eee9cd" stroke="#526477" stroke-width="2"/><path d="M8 6h31v10H8z" fill="#84aed8"/><path d="M14 21h19m-19 5h17m-17 5h12" stroke="#5b7386" stroke-width="2"/><circle cx="35" cy="34" r="10" fill="#2b74b7" stroke="#e7f7ff" stroke-width="2"/><path d="M35 31v7" stroke="#fff" stroke-width="2.5"/><circle cx="35" cy="28" r="1.3" fill="white"/>',
    close: '<path d="m13 13 22 22m0-22L13 35" fill="none" stroke="currentColor" stroke-width="5"/>',
    minimize: '<path d="M11 34h26" stroke="currentColor" stroke-width="6"/>',
    maximize: '<rect x="12" y="11" width="24" height="25" fill="none" stroke="currentColor" stroke-width="4"/><path d="M12 15h24" stroke="currentColor" stroke-width="4"/>',
    restore: '<path d="M18 10h21v21H31M9 18h22v21H9z" fill="none" stroke="currentColor" stroke-width="4"/>',
    resize: '<path d="M18 40 40 18M29 40l11-11m-2 11 2-2" stroke="currentColor" stroke-width="4"/>',
    volume: '<path d="M7 20v9h8l10 8V11l-10 9z" fill="#91b6cf" stroke="#385269" stroke-width="2"/><path d="M30 18q8 6 0 12m5-18q16 12 0 24" fill="none" stroke="#478f89" stroke-width="3"/>',
    muted: '<path d="M7 20v9h8l10 8V11l-10 9z" fill="#91b6cf" stroke="#385269" stroke-width="2"/><path d="m31 19 12 12m0-12L31 31" stroke="#c64c61" stroke-width="3"/>',
    clock: '<circle cx="24" cy="24" r="17" fill="#edf4fb" stroke="#628aa8" stroke-width="3"/><path d="M24 12v13l9 5" fill="none" stroke="#213b52" stroke-width="3"/><circle cx="24" cy="24" r="2" fill="#db6e57"/>',
    power: '<circle cx="24" cy="24" r="18" fill="#bb6c59" stroke="#723e41" stroke-width="2"/><path d="M24 10v15m-7-10a11 11 0 1 0 14 0" fill="none" stroke="#fff4d9" stroke-width="3"/>',
    refresh: '<circle cx="24" cy="24" r="18" fill="#74b5ad"/><path d="M34 21a10 10 0 1 0 0 7m0-16v10H24" fill="none" stroke="#163b54" stroke-width="3"/>',
    flag: '<path d="M22 9v28m-9 2h18" stroke="#29344c" stroke-width="4"/><path d="m23 9 15 7-15 5z" fill="#e1554f"/>',
    bomb: '<path d="M30 16c4-8 7-9 10-9" fill="none" stroke="#da7644" stroke-width="3"/><circle cx="23" cy="28" r="13" fill="#263247"/><circle cx="18" cy="23" r="3" fill="#b6d7ec"/><path d="M38 3v7m-4-3h8" stroke="#f6b946" stroke-width="2"/>',
    smile: '<circle cx="24" cy="24" r="18" fill="#ffd363" stroke="#8f6533" stroke-width="2"/><circle cx="17" cy="20" r="2.7" fill="#503946"/><circle cx="31" cy="20" r="2.7" fill="#503946"/><path d="M15 28q9 12 18 0" fill="none" stroke="#503946" stroke-width="2.6"/>',
    win: '<circle cx="24" cy="24" r="18" fill="#ffd363" stroke="#8f6533" stroke-width="2"/><path d="M12 17h10v7H12zm14 0h10v7H26zm-4 2h4" fill="#334056" stroke="#334056" stroke-width="2"/><path d="M15 29q9 11 18 0" fill="none" stroke="#503946" stroke-width="2.6"/>',
    lose: '<circle cx="24" cy="24" r="18" fill="#ffd363" stroke="#8f6533" stroke-width="2"/><path d="m14 17 6 6m0-6-6 6m14-6 6 6m0-6-6 6m-11 10q7-7 14 0" fill="none" stroke="#503946" stroke-width="2.5"/>'
  };

  const sharedFiles = {
    computer: 'my-computer', trash: 'recycle-bin-empty', trashFull: 'recycle-bin-full',
    note: 'notepad', paint: 'paint', mine: 'minesweeper', terminal: 'cmd',
    display: 'display-properties', about: 'system-info', folder: 'folder',
    start: 'start-flag', power: 'shutdown', refresh: 'restart',
    volume: 'tray-volume', muted: 'tray-volume', trayTheme: 'tray-theme',
    error: 'dialog-error', info: 'dialog-info', warning: 'dialog-warning'
  };
  const fallbacks = { trayTheme: 'display', error: 'about', info: 'about', warning: 'about' };
  const iconPacks = {
    win98: sharedFiles, winxp: sharedFiles,
    win7: { ...sharedFiles, start: 'start-orb' },
    dark5g: { ...sharedFiles, start: 'start-logo' }
  };
  const pixelControls = {
    minimize: '<path d="M8 30h24v6H8z" fill="currentColor"/>',
    maximize: '<path d="M8 8h32v32H8zm5 10v17h22V18z" fill="currentColor" fill-rule="evenodd"/>',
    restore: '<path d="M18 7h23v22h-7v-5h3V13H22v3h-4zM7 17h26v25H7zm4 9v12h18V26z" fill="currentColor" fill-rule="evenodd"/>',
    close: '<path d="M8 8h6l10 10L34 8h6v6L30 24l10 10v6h-6L24 30 14 40H8v-6l10-10L8 14z" fill="currentColor"/>'
  };
  const neonControls = {
    minimize: '<path d="M11 29h26" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
    maximize: '<rect x="11" y="11" width="26" height="26" rx="5" fill="none" stroke="currentColor" stroke-width="4"/>',
    restore: '<path d="M19 17v-4q0-3 3-3h13q3 0 3 3v13q0 3-3 3h-4" fill="none" stroke="currentColor" stroke-width="4"/><rect x="10" y="18" width="21" height="21" rx="4" fill="none" stroke="currentColor" stroke-width="4"/>',
    close: '<path d="m13 13 22 22m0-22L13 35" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'
  };
  const controlPacks = { win98: pixelControls, dark5g: neonControls };
  function icon(name, classes = '') {
    const attributes = 'class="os-icon ' + classes + '" data-os-icon="' + name + '" aria-hidden="true"';
    const theme = document.documentElement.dataset.theme;
    const file = iconPacks[theme]?.[name];
    if (file) return '<img ' + attributes + ' alt="" draggable="false" src="./assets/' + theme + '/icons/' + file + '.svg">';
    const glyph = controlPacks[theme]?.[name] || art[fallbacks[name] || name] || art.folder;
    return '<svg ' + attributes + ' viewBox="0 0 48 48" focusable="false">' + glyph + '</svg>';
  }
  icon.replace = (element, name = element.dataset.osIcon) => {
    const classes = [...element.classList].filter(value => value !== 'os-icon').join(' ');
    element.outerHTML = icon(name, classes);
  };
  icon.refresh = () => document.querySelectorAll('[data-os-icon]').forEach(element => {
    const name = element.dataset.osIcon;
    if (Object.hasOwn(sharedFiles, name) || Object.hasOwn(pixelControls, name)) icon.replace(element);
  });
  window.OSIcons = icon;
})();
