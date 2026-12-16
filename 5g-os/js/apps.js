(() => {
  'use strict';

  const one = (root, selector) => root.querySelector(selector);
  const ui = (action, label, attrs = '') => `<button type="button" class="ui-button" data-act="${action}" ${attrs}>${label}</button>`;
  // Two-step in-page confirmation: native confirm() can be blocked silently
  // in some embedded/mobile browsers, leaving the button apparently dead.
  function armConfirm(button, prompt, action) {
    if (button.dataset.armed === 'true') {
      clearTimeout(Number(button.dataset.armTimer));
      delete button.dataset.armed;
      button.innerHTML = button.dataset.armLabel;
      action();
      return;
    }
    button.dataset.armLabel = button.innerHTML;
    button.dataset.armed = 'true';
    button.textContent = prompt;
    button.dataset.armTimer = String(setTimeout(() => {
      delete button.dataset.armed;
      button.innerHTML = button.dataset.armLabel;
    }, 3000));
  }
  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function display(root, system) {
    root.innerHTML = `<div class="app-pad settings">
      <div class="screen-preview"><div class="mini-window"><b>5G OS</b><p>桌面預覽</p></div></div>
      <div class="settings-fields">
        <label>主題<select data-setting="theme">${Object.entries(system.themes).map(([key, [name]]) => `<option value="${key}">${name}</option>`).join('')}</select></label>
        <label>桌布<select data-setting="wallpaper"></select></label>
      </div></div>`;
    const theme = one(root, '[data-setting="theme"]'), wallpaper = one(root, '[data-setting="wallpaper"]');
    let optionsTheme;
    const update = () => {
      const activeTheme = system.getTheme();
      theme.value = activeTheme;
      if (activeTheme !== optionsTheme) {
        wallpaper.replaceChildren(new Option('跟隨主題', 'auto'), ...Object.entries(system.availableWallpapers()).map(([key, [name]]) => new Option(name, key)));
        optionsTheme = activeTheme;
      }
      wallpaper.value = system.getWallpaper();
      one(root, '.screen-preview').style.setProperty('--preview', system.background());
    };
    theme.addEventListener('change', () => system.setTheme(theme.value));
    wallpaper.addEventListener('change', () => system.setWallpaper(wallpaper.value));
    window.addEventListener('os-appearance', update);
    update();
    return () => window.removeEventListener('os-appearance', update);
  }

  function notepad(root, system) {
    root.innerHTML = `<div class="app-fill notepad">
      <div class="app-toolbar"><label>字體大小 <select aria-label="字體大小"><option value="14">14 px</option><option value="16">16 px</option><option value="20">20 px</option><option value="24">24 px</option></select></label>
      ${ui('clear', '清空')} ${ui('download', '下載 TXT')}</div>
      <textarea aria-label="記事本文字" placeholder="在這裡寫點什麼…" spellcheck="false"></textarea>
      <div class="app-status" aria-live="polite"></div></div>`;
    const input = one(root, 'textarea'), size = one(root, 'select'), status = one(root, '.app-status');
    const allowedSizes = ['14','16','20','24'];
    function load() {
      input.value = system.storage.get('note', '');
      const chosen = system.storage.get('note-size','16');
      size.value = allowedSizes.includes(chosen) ? chosen : '16';
      input.style.fontSize = size.value + 'px';
      showCount();
    }
    function showCount() { status.textContent = [...input.value].length + ' 字元 · 已儲存於此瀏覽器'; }
    function save() { system.storage.set('note', input.value); showCount(); }
    input.addEventListener('input', save);
    size.addEventListener('change', () => { system.storage.set('note-size', size.value); input.style.fontSize = size.value + 'px'; });
    one(root, '[data-act="clear"]').addEventListener('click', () => {
      if (!input.value) return;
      const trash = system.storage.get('trash', []);
      system.storage.set('trash', [{ time: Date.now(), text: input.value }, ...trash].slice(0, 8));
      input.value = '';
      save();
      system.onRecycle();
      window.dispatchEvent(new Event('os-trash'));
      system.notify('記事已移到資源回收筒');
    });
    one(root, '[data-act="download"]').addEventListener('click', () => download(new Blob(['\ufeff',input.value],{type:'text/plain;charset=utf-8'}),'5G-記事本.txt'));
    window.addEventListener('os-note', load);
    load();
    return () => window.removeEventListener('os-note', load);
  }

  function recycle(root, system) {
    root.innerHTML = '<div class="app-pad"><h3>已清空的記事</h3><div class="recycle-items"></div></div>';
    function update() {
      const list = one(root, '.recycle-items');
      list.replaceChildren();
      const items = system.storage.get('trash', []);
      if (!items.length) { list.textContent = '資源回收筒是空的。'; return; }
      items.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'recycle-item';
        const label = document.createElement('span');
        label.textContent = [...item.text].slice(0,32).join('') || '記事';
        row.append(label);
        row.insertAdjacentHTML('beforeend',ui('restore','還原',`data-index="${index}"`));
        list.append(row);
      });
      list.insertAdjacentHTML('beforeend', ui('empty','清空回收筒'));
    }
    root.addEventListener('click', event => {
      const button = event.target.closest('button[data-act]');
      if (!button) return;
      const items = system.storage.get('trash', []);
      if (button.dataset.act === 'restore') {
        const [item] = items.splice(Number(button.dataset.index),1);
        if (!item) return;
        const current = system.storage.get('note','');
        if (current) items.unshift({ time:Date.now(), text:current });
        system.storage.set('note', item.text);
        system.storage.set('trash', items.slice(0,8));
        window.dispatchEvent(new Event('os-note'));
        system.open('note');
      } else if (button.dataset.act === 'empty') {
        armConfirm(button, '確定清空？再按一次', () => {
          system.storage.set('trash', []);
          system.onRecycle();
          update();
          system.notify('資源回收筒已清空');
        });
        return;
      }
      system.onRecycle();
      update();
    });
    window.addEventListener('os-trash', update);
    update();
    return () => window.removeEventListener('os-trash', update);
  }

  const colors = [['黑色','#192434'],['灰色','#71818f'],['白色','#ffffff'],['紅色','#dc3d54'],['橘色','#e67e26'],['黃色','#e9bb34'],['綠色','#2e9367'],['藍色','#346ed4'],['紫色','#894fba']];
  function paint(root, system) {
    root.innerHTML = `<div class="app-fill paint">
      <div class="app-toolbar"><div class="swatches" aria-label="調色盤">${colors.map(([name, color], index) => `<button type="button" class="swatch" data-color="${color}" style="--swatch:${color}" title="${name}" aria-label="${name}" aria-pressed="${index===0}"></button>`).join('')}</div>
      <label>自訂色 <input type="color" aria-label="自訂色" value="#192434"></label>
      <label>粗細 <input type="range" aria-label="筆刷粗細" min="1" max="36" value="5"></label>
      ${ui('eraser','橡皮擦','aria-pressed="false"')} ${ui('clear','清空')} ${ui('download','下載 PNG')}</div>
      <div class="paint-area"><canvas width="720" height="440" aria-label="小畫家畫布"></canvas></div>
      <div class="app-status">720 × 440 px</div></div>`;
    const canvas = one(root,'canvas'), ctx = canvas.getContext('2d');
    const custom = one(root,'input[type="color"]'), size = one(root,'input[type="range"]');
    const eraser = one(root,'[data-act="eraser"]');
    let color = colors[0][1], erasing = false, last = null, pointer = null;
    function clear() { ctx.fillStyle='#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); }
    function updateColor(value) {
      color = value;
      custom.value = value;
      erasing = false;
      eraser.setAttribute('aria-pressed','false');
      for (const swatch of root.querySelectorAll('.swatch')) swatch.setAttribute('aria-pressed',String(swatch.dataset.color===value));
    }
    function coordinate(event) {
      const box = canvas.getBoundingClientRect();
      return { x:(event.clientX-box.left)*canvas.width/box.width, y:(event.clientY-box.top)*canvas.height/box.height };
    }
    function stroke(from, to) {
      ctx.strokeStyle = erasing ? '#fff' : color;
      ctx.lineWidth = Math.max(erasing ? 10 : 1, Number(size.value));
      ctx.lineCap='round'; ctx.lineJoin='round';
      ctx.beginPath(); ctx.moveTo(from.x,from.y); ctx.lineTo(to.x + .02,to.y + .02); ctx.stroke();
    }
    canvas.addEventListener('pointerdown',event => {
      if (event.button !== 0 || pointer !== null) return;
      pointer=event.pointerId; last=coordinate(event);
      canvas.setPointerCapture(pointer); stroke(last,last);
    });
    canvas.addEventListener('pointermove',event => {
      if (event.pointerId!==pointer) return;
      const next=coordinate(event); stroke(last,next); last=next;
    });
    canvas.addEventListener('lostpointercapture', () => { pointer=null; last=null; });
    root.addEventListener('click',event => {
      const button=event.target.closest('button');
      if (!button) return;
      if (button.dataset.color) updateColor(button.dataset.color);
      if (button.dataset.act==='eraser') { erasing=!erasing; eraser.setAttribute('aria-pressed',String(erasing)); }
      if (button.dataset.act==='clear') armConfirm(button, '確定清空？再按一次', () => { clear(); system.notify('畫布已清空'); });
      if (button.dataset.act==='download') canvas.toBlob(blob=>blob?download(blob,'5G-小畫家.png'):system.notify('無法產生圖片'),'image/png');
    });
    custom.addEventListener('input',()=>updateColor(custom.value));
    clear();
  }

  function mines(root, system) {
    root.innerHTML = `<div class="mine-app">
      <div class="mine-controls"><output class="mine-counter" data-readout="remaining" aria-label="剩餘地雷"></output>
        ${ui('new',system.icon('smile'),'aria-label="重新開始踩地雷"')}
        <output class="mine-counter" data-readout="time" aria-label="經過秒數">000</output></div>
      <div class="app-toolbar mine-options"><label>難度 <select aria-label="踩地雷難度"><option value="9">初級 9 × 9</option><option value="16">中級 16 × 16</option></select></label>
        ${ui('flag',system.icon('flag')+'插旗模式','aria-pressed="false"')}</div>
      <div class="mine-board" aria-label="踩地雷棋盤"></div><p class="mine-status" role="status"></p></div>`;
    const board = one(root,'.mine-board'), status = one(root,'.mine-status');
    const difficulty = one(root,'select'), flagButton = one(root,'[data-act="flag"]');
    const reset = one(root,'[data-act="new"]'), remaining = one(root,'[data-readout="remaining"]'), clock = one(root,'[data-readout="time"]');
    let size, mineCount, cells, buttons, flagMode, started, game, timer, opened, elapsed;
    function neighbors(index) {
      const results = [], row = Math.floor(index/size), col = index%size;
      for (let r = Math.max(0,row-1); r <= Math.min(size-1,row+1); r++) {
        for (let c = Math.max(0,col-1); c <= Math.min(size-1,col+1); c++) {
          const other = r*size+c;
          if (other!==index) results.push(other);
        }
      }
      return results;
    }
    const countText = value => String(Math.min(999,value)).padStart(3,'0');
    function paintCell(index) {
      const cell=cells[index], button=buttons[index];
      const reveal=cell.open || (game==='lost' && cell.mine);
      button.toggleAttribute('data-open',reveal);
      button.toggleAttribute('data-blast',cell.blast);
      const value=reveal && !cell.mine && cell.count ? String(cell.count) : '';
      button.dataset.value=value;
      const label=cell.mine && reveal?'地雷':reveal?value||'空白':cell.flag?'已插旗':'未翻開';
      button.setAttribute('aria-label',`第 ${Math.floor(index/size)+1} 橫，第 ${index%size+1} 排，${label}`);
      button.innerHTML=cell.mine && reveal?system.icon('bomb'):cell.flag?system.icon('flag'):value;
    }
    function update() {
      board.dataset.state = game;
      remaining.textContent = countText(mineCount - cells.filter(cell=>cell.flag).length);
      cells.forEach((_,index)=>paintCell(index));
    }
    function newGame() {
      clearInterval(timer);
      size=Number(difficulty.value); mineCount=size===9?10:40;
      flagMode=false;started=false;elapsed=0;opened=0;game='ready';
      cells=Array.from({length:size*size},()=>({mine:false,flag:false,open:false,count:0,blast:false}));
      board.style.setProperty('--size',size);
      buttons=cells.map((_,index)=>{
        const button=document.createElement('button');
        button.type='button';button.className='mine-cell';button.dataset.index=index;button.tabIndex=index===0?0:-1;
        return button;
      });
      board.replaceChildren(...buttons);
      flagButton.setAttribute('aria-pressed','false');reset.innerHTML=system.icon('smile');
      clock.textContent='000';status.textContent='翻開一格開始。右鍵、F 鍵或插旗模式可標記地雷。';
      update();
    }
    function begin(first) {
      const safe=new Set([first,...neighbors(first)]);
      const positions=cells.map((_,index)=>index).filter(index=>!safe.has(index));
      for(let i=positions.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [positions[i],positions[j]]=[positions[j],positions[i]];
      }
      positions.slice(0,mineCount).forEach(index=>{cells[index].mine=true;});
      cells.forEach((cell,index)=>{cell.count=neighbors(index).filter(other=>cells[other].mine).length;});
      game='playing';started=true;
      timer=setInterval(()=>{clock.textContent=countText(++elapsed);},1000);
      status.textContent='遊戲進行中';
    }
    function flag(index) {
      const cell=cells[index];
      if (cell.open || (game!=='ready' && game!=='playing') || (!cell.flag && cells.filter(c=>c.flag).length>=mineCount)) return;
      cell.flag=!cell.flag;
      update();
    }
    function reveal(index) {
      if (game!=='ready' && game!=='playing') return;
      const first=cells[index];
      if (first.open || first.flag) return;
      if (!started) begin(index);
      if (first.mine) {
        first.open=true;first.blast=true;game='lost';
        clearInterval(timer);reset.innerHTML=system.icon('lose');
        status.textContent='踩到地雷了。按笑臉再試一次。';update();
        return;
      }
      const stack=[index];
      while(stack.length) {
        const next=stack.pop(), cell=cells[next];
        if (cell.open || cell.flag || cell.mine) continue;
        cell.open=true;opened++;
        if (cell.count===0) stack.push(...neighbors(next));
      }
      if (opened===cells.length-mineCount) {
        game='won';clearInterval(timer);reset.innerHTML=system.icon('win');
        cells.forEach(cell=>{if(cell.mine)cell.flag=true;});
        status.textContent='成功清除所有安全格！';
      }
      update();
    }
    function selected(event) { return event.target.closest('[data-index]'); }
    board.addEventListener('click',event=> {
      const button=selected(event);
      if (!button) return;
      if (flagMode) flag(Number(button.dataset.index)); else reveal(Number(button.dataset.index));
    });
    board.addEventListener('contextmenu',event=>{
      const button=selected(event);
      if (button) { event.preventDefault(); flag(Number(button.dataset.index)); }
    });
    board.addEventListener('focusin',event=>{
      const button=selected(event);
      if (button) { buttons.forEach(item=>{item.tabIndex=item===button?0:-1;}); }
    });
    board.addEventListener('keydown',event=> {
      const button=selected(event);
      if(!button)return;
      const index=Number(button.dataset.index);
      if(event.key.toLowerCase()==='f'){event.preventDefault();flag(index);return;}
      const offset={ArrowUp:-size,ArrowDown:size,ArrowLeft:-1,ArrowRight:1}[event.key];
      if(offset===undefined)return;
      event.preventDefault();
      if(event.key==='ArrowLeft' && index%size===0 || event.key==='ArrowRight' && index%size===size-1)return;
      buttons[index+offset]?.focus();
    });
    difficulty.addEventListener('change',newGame);
    reset.addEventListener('click',newGame);
    flagButton.addEventListener('click',()=>{flagMode=!flagMode;flagButton.setAttribute('aria-pressed',String(flagMode));});
    newGame();
    return () => clearInterval(timer);
  }

  function terminal(root, system) {
    root.innerHTML = '<div class="terminal"><canvas class="matrix" aria-hidden="true" hidden></canvas><div class="terminal-lines" role="log" aria-live="polite"></div><form class="terminal-prompt"><label for="terminal-input">5G:\\&gt;</label><input id="terminal-input" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="輸入指令"></form></div>';
    const lines=one(root,'.terminal-lines'), form=one(root,'form'), input=one(root,'input');
    const canvas=one(root,'canvas'), ctx=canvas.getContext('2d');
    const history=[];
    let index=0, effect=null, drops=[];
    const fortunes=['今天很適合整理筆記，找到一個之前漏掉的好點子。','試著問一個好問題，班上可能有人有意想不到的答案。','先完成最小的一件事，接下來會比較順。','今天適合和同學交換一本書或一個新發現。','把一個困難的題目分成兩步，你會更快看見解法。','今天給自己一點練習時間，進步會出現在下一次。','一個小小的幫忙，有機會讓同學度過更順利的一天。'];
    function line(value, kind) {
      const item=document.createElement('div');
      item.textContent=value;
      if (kind) item.insertAdjacentHTML('afterbegin', system.icon(kind, 'luna-terminal-icon'));
      lines.append(item);
      while(lines.children.length>200)lines.firstElementChild.remove();
      lines.scrollTop=lines.scrollHeight;
    }
    function commandError(message, kind = 'error') {
      line(message, kind);
      system.playSound('error');
    }
    function matrixFrame() {
      const width=canvas.clientWidth,height=canvas.clientHeight;
      if(!width || !height) return;
      if(canvas.width!==width || canvas.height!==height || !drops.length) {
        canvas.width=width;canvas.height=height;drops=Array(Math.ceil(width/13)).fill(0);
      }
      ctx.fillStyle='#10171435';ctx.fillRect(0,0,width,height);
      ctx.fillStyle='#79ff9b';ctx.font='13px Consolas,monospace';
      drops.forEach((y,x)=>{
        ctx.fillText('0123456789ABCDE五庚'[Math.floor(Math.random()*17)]||'5',x*13,y*14);
        drops[x]=y*14>height && Math.random()>.96?0:y+1;
      });
    }
    function toggleMatrix() {
      if(effect!==null){clearInterval(effect);effect=null;canvas.hidden=true;line('矩陣特效已關閉。');return;}
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){line('裝置已設定減少動態效果。', 'info');return;}
      canvas.hidden=false;effect=setInterval(matrixFrame,60);line('矩陣特效已開啟。再次輸入 matrix 可關閉。');
    }
    const commands={
      help:()=>line('help · about · date · theme <win98|winxp|win7|dark5g> · fortune · matrix · clear'),
      about:()=>line('5G OS v1.0（五年庚班靜態實驗室）｜' + system.themes[system.getTheme()][0]),
      date:()=>line(system.getDate()+'（Asia/Taipei）'),
      theme:args=>{
        if (system.setTheme(args[0])) line('已套用 '+system.themes[args[0]][0]);
        else commandError('用法：theme <win98|winxp|win7|dark5g>', 'warning');
      },
      fortune:()=>{
        const day=system.getDayKey();
        const stamp=[...day].reduce((total,char)=>(total*31+char.charCodeAt(0))>>>0,0);
        line('五年庚班每日運勢｜'+fortunes[stamp%fortunes.length]);
      },
      matrix:toggleMatrix,
      clear:()=>lines.replaceChildren()
    };
    line('5G Shell v1.0 · 輸入 help 查看指令。');
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const raw=input.value.trim(); if(!raw)return;
      input.value='';history.push(raw);index=history.length;
      line('5G:\\> '+raw);
      const [name,...args]=raw.toLowerCase().split(/\s+/);
      if(Object.hasOwn(commands,name))commands[name](args);else commandError('找不到指令。請輸入 help。');
    });
    input.addEventListener('keydown',event=>{
      if(!['ArrowUp','ArrowDown'].includes(event.key))return;
      event.preventDefault();
      index=Math.max(0,Math.min(history.length,index+(event.key==='ArrowUp'?-1:1)));
      input.value=history[index]||'';
    });
    return ()=>clearInterval(effect);
  }

  function about(root, system) {
    root.innerHTML = `<div class="app-pad"><div class="about-head"><div class="about-logo">${system.icon('start')}</div><div><h3>5G OS v1.0</h3><p>五年庚班靜態實驗室</p></div></div>
      <dl class="about-specs"><dt>目前主題</dt><dd data-about-theme></dd><dt>模擬處理器</dt><dd>5G 虛擬核心 × 1</dd><dt>模擬記憶體</dt><dd>64 MB</dd><dt>顯示器</dt><dd data-about-screen></dd><dt>資料儲存</dt><dd>瀏覽器本機</dd></dl>
      ${ui('egg','檢查實驗室訊號')}<p role="status"></p></div>`;
    const update = () => {
      one(root,'[data-about-theme]').textContent=system.themes[system.getTheme()][0];
      one(root,'[data-about-screen]').textContent=`${innerWidth} × ${innerHeight} px（目前視窗）`;
    };
    one(root,'[data-act="egg"]').addEventListener('click',()=>{
      one(root,'[role="status"]').textContent='訊號接通。輸入 fortune 可接收今天的班級訊息。';
      system.open('terminal');
    });
    window.addEventListener('os-appearance',update);window.addEventListener('resize',update);update();
    return ()=>{window.removeEventListener('os-appearance',update);window.removeEventListener('resize',update);};
  }

  function computer(root, system, apps) {
    const quick=['note','paint','mine','terminal','display','about'];
    root.innerHTML = `<div class="app-fill computer">
      <div class="computer-address">${system.icon('folder')} <strong>桌面 / 5G 電腦</strong></div>
      <div class="computer-hero">${system.icon('computer')}<div><h3>五年庚班的桌面</h3><p>開啟程式，開始今天的班級任務。</p></div></div>
      <div class="computer-apps">${quick.map(id=>`<button type="button" class="computer-app" data-open="${id}">${system.icon(apps[id].icon)}<span>${apps[id].title}</span></button>`).join('')}</div>
      <div class="app-status">${quick.length} 個程式</div></div>`;
    root.addEventListener('click',event=>{
      const app=event.target.closest('[data-open]')?.dataset.open;
      if(app)system.open(app);
    });
  }

  window.OSCreateApps = system => {
    const apps = {
      computer: { title:'5G 電腦', icon:'computer', width:620, height:350, mount:root=>computer(root,system,apps) },
      recycle: { title:'資源回收筒', icon:'trash', width:435, height:290, mount:root=>recycle(root,system) },
      display: { title:'外觀與主題', icon:'display', width:480, height:380, mount:root=>display(root,system) },
      note: { title:'記事本', icon:'note', width:580, height:385, mount:root=>notepad(root,system) },
      paint: { title:'小畫家', icon:'paint', width:755, height:560, mount:root=>paint(root,system) },
      mine: { title:'踩地雷', icon:'mine', width:575, height:615, mount:root=>mines(root,system) },
      terminal: { title:'5G 終端機', icon:'terminal', width:580, height:380, mount:root=>terminal(root,system) },
      about: { title:'關於 5G OS', icon:'about', width:435, height:365, mount:root=>about(root,system) }
    };
    return apps;
  };
})();
