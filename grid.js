/* grid.js - 격자 화면 그리기와 마우스/터치 조작 */
window.PM = window.PM || {};
(function (PM) {
  const $ = id => document.getElementById(id);
  let cell = 40;
  PM.cell = () => cell;
  PM.vs = 1;
  PM.px = () => cell * PM.vs;                      // 칸 1개가 화면에서 차지하는 px
  PM.fs = (size) => size * cell / 40;            // 글자 크기를 칸 크기에 비례시킴 (내보내기와 같은 식)

  PM.layout = function () {
    const st = $('stage'), s = PM.state;
    const w = st.clientWidth - 32, h = st.clientHeight - 32;
    // 확대/축소는 칸 크기를 바꾸지 않고, 고정 크기(칸 = 40px)로 그린 판 전체를 비율만 키우고 줄임 → 글자·테두리 비율이 항상 같음
    const fit = Math.max(14, Math.min(w / s.cols, h / s.rows, 72));
    cell = 40;
    PM.vs = fit * (PM.zoom || 1) / cell;                   // 화면 배율 (칸 1개가 화면에서 cell*vs px)
    const b = $('board'), bx = $('boardbox');
    b.style.width = s.cols * cell + 'px';
    b.style.height = s.rows * cell + 'px';
    b.style.transform = 'scale(' + PM.vs + ')';
    b.style.setProperty('--inv', 1 / PM.vs);
    bx.style.width = s.cols * cell * PM.vs + 'px';
    bx.style.height = s.rows * cell * PM.vs + 'px';
    if (PM.updateRealPx) PM.updateRealPx();
    PM.paintBg();
  };

  // 격자 선 아래에 배경(단색 / 그라데이션 / 이미지)을 깔기
  PM.paintBg = function () {
    const s = PM.state, b = $('board'), c = cell + 'px ' + cell + 'px';
    const lines = 'linear-gradient(to right, #e3e6e9 1px, transparent 1px), linear-gradient(to bottom, #e3e6e9 1px, transparent 1px)';
    const on = PM.showGrid !== false;
    let layer = '', size = '';
    if (s.bgType === 'grad') { layer = `, linear-gradient(${s.bgAngle}deg, ${s.bg}, ${s.bg2})`; size = ', 100% 100%'; }
    else if (s.bgType === 'image' && s.bgImg && PM.imgs[s.bgImg]) { layer = `, url("${PM.imgs[s.bgImg]}")`; size = ', cover'; }
    b.style.backgroundColor = s.bg;
    if (on) {
      b.style.backgroundImage = lines + layer;
      b.style.backgroundSize = c + ', ' + c + size;
      b.style.backgroundRepeat = 'repeat, repeat' + (layer ? ', no-repeat' : '');
      b.style.backgroundPosition = '0 0, 0 0' + (layer ? ', center' : '');
    } else {
      b.style.backgroundImage = layer ? layer.slice(2) : 'none';
      b.style.backgroundSize = layer ? size.slice(2) : 'auto';
      b.style.backgroundRepeat = 'no-repeat'; b.style.backgroundPosition = 'center';
    }
  };

  PM.renderBlocks = function () {
    const board = $('board');
    board.querySelectorAll('.block').forEach(e => e.remove());
    PM.state.blocks.forEach(b => board.appendChild(blockEl(b)));
  };

  PM.renderAll = function () {
    PM.layout(); PM.renderBlocks();
    $('cols').value = PM.state.cols; $('rows').value = PM.state.rows;
    PM.renderInspector();
  };

  function el(tag, cls, css, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (css) Object.assign(e.style, css);
    if (text != null) e.textContent = text;
    return e;
  }

  function blockEl(b) {
    const t = PM.TYPES[b.type], c = cell, gp = PM.state.gap * c / 40;
    const W = Math.max(4, b.w * c - gp), H = Math.max(4, b.h * c - gp), rad = PM.state.radius * c / 40;
    const bs = b.bs || 'solid', css = PM.cssBorder(bs), bub = !!t.bubble;
    const sw = b.bw ? Math.max(1, b.bw * c / 40) : 0, shp = PM.state.shadow * c / 40, shc = PM.state.shadowColor || b.border;
    const e = el('div', 'block' + (PM.sel === b.id ? ' sel' : '') + (bub ? ' bubble' : ''), {
      left: b.x * c + gp / 2 + 'px', top: b.y * c + gp / 2 + 'px', width: W + 'px', height: H + 'px',
      borderRadius: bub ? '0' : rad + 'px',
      boxShadow: bub ? 'none' : bs === 'soft' ? `0 ${0.08 * c}px ${0.3 * c}px rgba(0,0,0,.16)` : PM.state.shadow ? `${shp}px ${shp}px 0 ${shc}` : 'none',
      background: bub ? 'transparent' : b.fill, color: b.color,
      border: (!bub && css ? sw : 0) + 'px solid ' + b.border
    });
    e.dataset.id = b.id;
    const fid = b.font || PM.state.font;
    e.style.fontFamily = PM.fontCss(fid);
    e.style.fontWeight = PM.fontWeight(fid, false);
    e.style.setProperty('--wb', PM.fontWeight(fid, true));
    if (bub) {
      e.appendChild(PM.bubbleSvg(b, W, H, rad, sw, c, PM.state.shadow ? shp : 0, shc));
      const body = PM.bubbleBody(b, W, H, c), tx = textInner(b);
      Object.assign(tx.style, { position: 'absolute', left: body.x + 'px', top: body.y + 'px', width: body.w + 'px', height: body.h + 'px' });
      e.appendChild(tx);
    } else if (t.kind === 'text') e.appendChild(textInner(b));
    if (t.kind === 'image') e.appendChild(imgInner(b.imgKey, '100%', b));
    if (t.kind === 'timeline') e.appendChild(b.type === 'tl_h' ? tlH(b) : tlV(b));
    if (t.kind === 'color') {
      const sp = b.split || 75;
      e.appendChild(imgInner(b.imgKey, sp + '%', b));
      const bar = el('div', 'cbar', { height: 100 - sp + '%' });
      b.colors.slice(0, b.count).forEach(col => bar.appendChild(el('i', null, { background: col })));
      e.appendChild(bar);
    }
    if (!bub && !css) { const d = PM.decoSvg(b, W, H, rad, sw, c); if (d) e.appendChild(d); }
    if (PM.sel === b.id) e.appendChild(el('div', 'handle'));
    return e;
  }

  function textInner(b) {
    const k = cell / 40, fid = b.font || PM.state.font;
    const wrap = el('div', 'txt', { padding: `${0.05 * cell}px ${0.2 * cell}px`, textAlign: b.align, lineHeight: (b.lh || 135) / 100, justifyContent: { top: 'flex-start', bottom: 'flex-end' }[b.valign] || 'center' });
    const inner = el('div', 'txin');
    const sp = el('span', b.text ? '' : 'ph', {
      fontSize: PM.fs(b.size) + 'px', letterSpacing: (b.ls || 0) * k + 'px',
      fontWeight: PM.fontWeight(fid, b.bold), fontStyle: b.italic ? 'italic' : 'normal',
      textDecoration: b.underline ? 'underline' : 'none',
      background: b.hl || 'transparent'
    });
    if (!b.text) sp.textContent = '텍스트를 입력하세요';
    else if (!(b.runs && b.runs.length)) sp.textContent = b.text;
    else {                                              // 일부 글자에만 굵게/형광펜
      const arr = PM.styleArr(b), T = b.text; let i = 0;
      while (i < T.length) {
        const s = arr[i]; let j = i + 1;
        while (j < T.length && ((arr[j] && arr[j].bold) || false) === ((s && s.bold) || false) && ((arr[j] && arr[j].hl) || '') === ((s && s.hl) || '')) j++;
        if (s) sp.appendChild(el('span', null, { fontWeight: s.bold ? PM.fontWeight(fid, true) : '', background: s.hl || '' }, T.slice(i, j)));
        else sp.appendChild(document.createTextNode(T.slice(i, j)));
        i = j;
      }
    }
    inner.appendChild(sp); wrap.appendChild(inner);
    return wrap;
  }

  function imgInner(key, height, b) {
    const box = el('div', 'img', { height });
    if (key && PM.imgs[key]) {
      const i = el('img'); i.src = PM.imgs[key]; i.draggable = false;
      if (b) PM.applyCrop(i, PM.cropOf(b));
      box.appendChild(i);
    } else {
      box.classList.add('empty');
      box.appendChild(el('span', null, { fontSize: Math.max(10, cell * 0.3) + 'px' }, '두 번 눌러서 이미지 추가'));
    }
    if (b && b.cap) {                                  // 구석 글자 (커미션 출처 등)
      const k = cell / 40, p = b.capPos || 'br';
      const cp = el('div', 'cap', { fontSize: (b.capSize || 9) * k + 'px', color: b.capColor || '#fff', background: b.capBg === false ? 'transparent' : 'rgba(0,0,0,.45)', padding: `${2 * k}px ${5 * k}px`, margin: 4 * k + 'px', borderRadius: 3 * k + 'px', maxWidth: `calc(100% - ${8 * k}px)` }, b.cap);
      cp.style[p[0] === 't' ? 'top' : 'bottom'] = '0'; cp.style[p[1] === 'l' ? 'left' : 'right'] = '0';
      box.appendChild(cp);
    }
    return box;
  }

  function tlH(b) {
    const w = el('div', 'tl'), n = b.items.length, k = cell / 40, ds = b.dsz || 12, ts = b.tsz || 11, tg = b.tgap == null ? 9 : b.tgap, ls = (b.ls || 0) * k, lh = (b.lh || 130) / 100, lw = (b.lw || 2) * k, dw = (b.dw || 2) * k, dd = 10 * k + dw;
    w.appendChild(el('div', 'line h', { height: lw + 'px' }));
    b.items.forEach((it, i) => {
      const x = PM.tlPos(b, i) + '%';
      const dt = el('div', 'dot', { left: x, top: '50%', width: dd + 'px', height: dd + 'px', borderWidth: dw + 'px' }); dt.dataset.i = i; w.appendChild(dt);
      w.appendChild(el('div', 'lab d', { left: x, bottom: `calc(50% + ${tg * k}px)`, width: 100 / n + '%', fontSize: ds * k + 'px', letterSpacing: ls + 'px', lineHeight: lh }, it.d));
      w.appendChild(el('div', 'lab', { left: x, top: `calc(50% + ${tg * k}px)`, width: 100 / n + '%', fontSize: ts * k + 'px', letterSpacing: ls + 'px', lineHeight: lh }, it.t));
    });
    return w;
  }

  function tlV(b) {
    const w = el('div', 'tl'), n = b.items.length, k = cell / 40, ds = b.dsz || 12, ts = b.tsz || 11, tg = b.tgap == null ? 9 : b.tgap, ls = (b.ls || 0) * k, lh = (b.lh || 130) / 100, lw = (b.lw || 2) * k, dw = (b.dw || 2) * k, dd = 10 * k + dw;
    w.appendChild(el('div', 'line v', { left: 0.5 * cell + 'px', width: lw + 'px' }));
    b.items.forEach((it, i) => {
      const y = PM.tlPos(b, i) + '%';
      const dt = el('div', 'dot', { left: 0.5 * cell + 'px', top: y, width: dd + 'px', height: dd + 'px', borderWidth: dw + 'px' }); dt.dataset.i = i; w.appendChild(dt);
      const l = el('div', 'vlab', { top: y, left: (27 + tg) * k + 'px', right: 0.2 * cell + 'px', letterSpacing: ls + 'px', lineHeight: lh });
      l.appendChild(el('b', null, { fontSize: ds * k + 'px' }, it.d));
      l.appendChild(el('span', null, { fontSize: ts * k + 'px' }, it.t));
      w.appendChild(l);
    });
    return w;
  }

  /* ---------- 조작 ---------- */
  const boards = () => $('board');
  const inside = r => r.x >= 0 && r.y >= 0 && r.x + r.w <= PM.state.cols && r.y + r.h <= PM.state.rows;
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const free = (r, ignore) => inside(r) && !PM.state.blocks.some(b => b.id !== ignore && overlap(r, b));

  function cellAt(ev) {
    const r = boards().getBoundingClientRect();
    return {
      x: Math.min(PM.state.cols - 1, Math.max(0, Math.floor((ev.clientX - r.left) / PM.px()))),
      y: Math.min(PM.state.rows - 1, Math.max(0, Math.floor((ev.clientY - r.top) / PM.px())))
    };
  }

  let mode = null, start = null, drag = null, rubber = null, changed = false, dragged = false, lastTap = { id: null, t: 0 };

  function hideMenu() {
    $('menu').hidden = true;
    if (rubber) { rubber.remove(); rubber = null; }
    PM.pending = null;
  }
  PM.hideMenu = hideMenu;

  PM.openPanel = () => $('panel').classList.remove('collapsed');
  function select(id) { PM.sel = id; if (id) PM.openPanel(); PM.renderBlocks(); PM.renderInspector(); }
  PM.select = select;

  function onDown(ev) {
    hideMenu();
    const handle = ev.target.closest('.handle'), blEl = ev.target.closest('.block');
    const c = cellAt(ev);
    const hit = blEl ? PM.get(blEl.dataset.id) : PM.state.blocks.find(k => overlap({ x: c.x, y: c.y, w: 1, h: 1 }, k));
    changed = false;
    const dotEl = ev.target.closest('.dot');
    if (dotEl && hit && PM.sel === hit.id && PM.TYPES[hit.type].kind === 'timeline') {   // 타임라인 점 끌기
      mode = 'node'; drag = { id: hit.id, i: +dotEl.dataset.i };
      boards().setPointerCapture(ev.pointerId); ev.preventDefault(); return;
    }
    if (hit) {
      const b = hit;
      if (PM.sel !== b.id) select(b.id);
      mode = handle ? 'resize' : 'move';
      drag = { id: b.id, dx: c.x - b.x, dy: c.y - b.y };
    } else {
      if (PM.sel) select(null);
      mode = 'select'; start = c;
      rubber = el('div', 'rubber'); boards().appendChild(rubber);
      drawRubber(c);
    }
    boards().setPointerCapture(ev.pointerId);
    ev.preventDefault();
  }

  function rectOf(c) {
    const x = Math.min(start.x, c.x), y = Math.min(start.y, c.y);
    return { x, y, w: Math.abs(start.x - c.x) + 1, h: Math.abs(start.y - c.y) + 1 };
  }

  function drawRubber(c) {
    const r = rectOf(c);
    Object.assign(rubber.style, { left: r.x * cell + 'px', top: r.y * cell + 'px', width: r.w * cell + 'px', height: r.h * cell + 'px' });
    rubber.classList.toggle('bad', !free(r));
    return r;
  }

  function onMove(ev) {
    if (!mode) return;
    const c = cellAt(ev);
    if (mode === 'select') { drawRubber(c); return; }
    const b = PM.get(drag.id); if (!b) return;
    if (mode === 'node') {
      const tl = boards().querySelector(`.block[data-id="${b.id}"] .tl`); if (!tl) return;
      const r = tl.getBoundingClientRect(), horiz = b.type === 'tl_h';
      const p = horiz ? (ev.clientX - r.left) / r.width : (ev.clientY - r.top) / r.height;
      b.items[drag.i].p = Math.round(Math.min(0.97, Math.max(0.03, p)) * 1000) / 10;
      changed = true; PM.renderBlocks(); return;
    }
    let r;
    if (mode === 'move') r = { x: c.x - drag.dx, y: c.y - drag.dy, w: b.w, h: b.h };
    else {
      r = { x: b.x, y: b.y, w: Math.max(1, c.x - b.x + 1), h: Math.max(1, c.y - b.y + 1) };
    }
    if (free(r, b.id) && (r.x !== b.x || r.y !== b.y || r.w !== b.w || r.h !== b.h)) {
      Object.assign(b, r); changed = true; PM.renderBlocks();
    }
  }

  function onUp(ev) {
    if (!mode) return;
    if (mode === 'select') {
      const r = rectOf(cellAt(ev));
      if (free(r)) {
        PM.pending = r;
        const m = $('menu');
        m.hidden = false;
        const mw = m.offsetWidth, mh = m.offsetHeight;
        m.style.left = Math.max(8, Math.min(innerWidth - mw - 8, ev.clientX + 8)) + 'px';
        m.style.top = Math.max(8, Math.min(innerHeight - mh - 8, ev.clientY + 8)) + 'px';
      } else { hideMenu(); PM.toast('이미 블록이 있는 칸은 선택할 수 없습니다.'); }
    } else if (changed) { PM.commit(); if (mode === 'node') PM.renderInspector(); }
    dragged = changed || mode === 'select';
    setTimeout(() => { dragged = false; }, 0);
    mode = null;
  }

  // 드래그를 중간에 끊을 때(두 손가락 제스처, 브라우저가 터치를 가져갈 때): 하던 동작을 취소하고 되돌림
  PM.abortDrag = function () {
    if (!mode) return;
    if (mode === 'select') hideMenu();
    else if (changed && PM.hist[PM.hi]) { PM.state = JSON.parse(PM.hist[PM.hi]); PM.renderAll(); }
    mode = null; changed = false;
  };

  // 같은 이미지/컬러 블록을 두 번 누르면 사진 고르기 (click 기반이라 iOS에서도 파일 선택이 열림)
  function onClick(ev) {
    if (dragged) return;
    const e = ev.target.closest('.block'); if (!e) return;
    const b = PM.get(e.dataset.id), now = Date.now();
    if (!b || !/image|color/.test(PM.TYPES[b.type].kind)) return;
    if (lastTap.id === b.id && now - lastTap.t < 450) { lastTap = { id: null, t: 0 }; PM.pickImage(b.id); }
    else lastTap = { id: b.id, t: now };
  }

  PM.buildMenu = function () {
    const m = $('menu'); m.innerHTML = '';
    m.appendChild(el('div', 'mt', null, '이 칸에 넣을 블록'));
    let group = '';
    Object.keys(PM.TYPES).forEach(k => {
      const t = PM.TYPES[k];
      if (t.group !== group) { group = t.group; m.appendChild(el('div', 'mg', null, group)); }
      const btn = el('button', null, null, t.label);
      btn.type = 'button';
      btn.addEventListener('click', () => addBlock(k));
      m.appendChild(btn);
    });
  };

  function addBlock(type) {
    const r = PM.pending; if (!r) return;
    const b = PM.newBlock(type, r.x, r.y, r.w, r.h);
    PM.state.blocks.push(b);
    hideMenu(); PM.sel = b.id; PM.openPanel();
    PM.renderBlocks(); PM.renderInspector(); PM.commit();
  }

  PM.initGrid = function () {
    const b = boards();
    b.addEventListener('pointerdown', onDown);
    b.addEventListener('pointermove', onMove);
    b.addEventListener('pointerup', onUp);
    b.addEventListener('pointercancel', () => PM.abortDrag());
    b.addEventListener('click', onClick);
    // 페어틀 밖 여백을 누르면 선택을 풀고 전체 설정으로
    $('stage').addEventListener('click', e => { if (e.target === $('stage')) { hideMenu(); if (PM.sel) select(null); } });
    new ResizeObserver(() => { PM.layout(); PM.renderBlocks(); }).observe($('stage'));
    PM.buildMenu();
  };

  // 격자 크기 변경: 블록이 잘리면 거절
  PM.resizeGrid = function (cols, rows) {
    cols = Math.min(PM.MAX, Math.max(1, cols | 0)); rows = Math.min(PM.MAX, Math.max(1, rows | 0));
    const cut = PM.state.blocks.some(b => b.x + b.w > cols || b.y + b.h > rows);
    if (cut) { PM.toast('블록이 잘리는 크기입니다. 블록을 먼저 옮기거나 지워 주세요.'); PM.renderAll(); return; }
    PM.state.cols = cols; PM.state.rows = rows;
    PM.renderAll(); PM.commit();
  };

  // 위/아래/왼쪽/오른쪽에 한 줄 추가 (최대 PM.MAX)
  PM.addLine = function (side) {
    const s = PM.state, v = side === 'top' || side === 'bottom';
    if ((v ? s.rows : s.cols) >= PM.MAX) { PM.toast('최대 ' + PM.MAX + '칸까지 늘릴 수 있습니다.'); return; }
    if (v) s.rows++; else s.cols++;
    if (side === 'top') s.blocks.forEach(b => b.y++);
    if (side === 'left') s.blocks.forEach(b => b.x++);
    PM.renderAll(); PM.commit();
  };

  // 가장자리 한 줄 삭제: 그 줄에 블록이 걸쳐 있으면 거절
  PM.delLine = function (side) {
    const s = PM.state, v = side === 'top' || side === 'bottom';
    if ((v ? s.rows : s.cols) <= 1) { PM.toast('더 줄일 수 없습니다.'); return; }
    const last = (v ? s.rows : s.cols) - 1, line = side === 'top' || side === 'left' ? 0 : last;
    const hit = s.blocks.some(b => v ? (b.y <= line && line < b.y + b.h) : (b.x <= line && line < b.x + b.w));
    if (hit) { PM.toast('그 줄에 블록이 있어서 지울 수 없습니다. 블록을 옮기거나 지운 뒤에 눌러 주세요.'); return; }
    if (v) s.rows--; else s.cols--;
    if (side === 'top') s.blocks.forEach(b => b.y--);
    if (side === 'left') s.blocks.forEach(b => b.x--);
    PM.renderAll(); PM.commit();
  };
})(window.PM);
