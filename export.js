/* export.js - 캔버스로 직접 그려서 PNG로 내보내기 (화면과 같은 규칙으로 계산) */
window.PM = window.PM || {};
(function (PM) {
  const CELL = 60, SCALE = 2;

  const loadImg = url => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url; });

  function cover(g, im, x, y, w, h, c) {
    c = c || { z: 1, x: 0.5, y: 0.5 };
    const s = Math.max(w / im.width, h / im.height), sw = w / s / c.z, sh = h / s / c.z;
    g.drawImage(im, (im.width - sw) * c.x, (im.height - sh) * c.y, sw, sh, x, y, w, h);
  }

  // 자간(ls)을 포함한 글자 폭
  const mw = (g, s, ls) => g.measureText(s).width + ls * [...s].length;

  // 글자 단위로 줄바꿈 (화면의 word-break: break-all 과 같은 결과)
  function wrap(g, text, maxW, ls) {
    ls = ls || 0;
    const lines = [];
    String(text).split('\n').forEach(p => {
      let cur = '';
      for (const ch of p) {
        if (ch === ' ') { cur += ch; continue; }       // 줄 끝 공백은 화면처럼 폭에 넣지 않음
        if (cur && mw(g, cur + ch, ls) > maxW) { lines.push(cur); cur = ch.trimStart(); } else cur += ch;
      }
      lines.push(cur);
    });
    return lines;
  }

  // 자간을 넣어 한 줄 쓰기 (align: 'left' | 'center')
  function put(g, s, x, y, ls, align, maxW) {
    if (!ls) { if (maxW) g.fillText(s, x, y, maxW); else g.fillText(s, x, y); return; }
    const tw = mw(g, s, ls), save = g.textAlign; g.textAlign = 'left';
    let cx = align === 'center' ? x - tw / 2 : x;
    for (const ch of s) { g.fillText(ch, cx, y); cx += g.measureText(ch).width + ls; }
    g.textAlign = save;
  }

  // 텍스트 블록: 글자마다 굵기·형광펜이 다를 수 있어서 글자 단위로 배치
  function drawText(g, b, x, y, w, h, F) {
    if (!b.text) return;
    const k = CELL / 40, fs = b.size * k, pad = 0.2 * CELL, lh = fs * (b.lh || 135) / 100, ls = (b.ls || 0) * k, maxW = w - pad * 2;
    const arr = PM.styleArr(b), T = b.text, it = b.italic ? 'italic ' : '';
    const fontOf = bold => `${it}${bold ? F.b : F.r} ${fs}px ${F.css}`;
    const lines = []; let cur = [];
    const lineW = l => l.reduce((s, c) => s + c.w, 0);
    for (let i = 0; i < T.length;) {
      const ch = String.fromCodePoint(T.codePointAt(i)), st = arr[i] || {}, bold = b.bold || !!st.bold;
      i += ch.length;
      if (ch === '\n') { lines.push(cur); cur = []; continue; }
      g.font = fontOf(bold);
      const c = { ch, bold, hl: st.hl || b.hl || '', w: g.measureText(ch).width + ls };
      if (ch !== ' ' && cur.length && lineW(cur) + c.w > maxW) { lines.push(cur); cur = []; }
      cur.push(c);
    }
    lines.push(cur);
    g.textBaseline = 'middle'; g.textAlign = 'left';
    const pv = 0.05 * CELL, tot = lines.length * lh;
    let ty = b.valign === 'top' ? y + pv + lh / 2 : b.valign === 'bottom' ? y + h - pv - tot + lh / 2 : y + (h - tot) / 2 + lh / 2;
    lines.forEach(line => {
      while (line.length && line[line.length - 1].ch === ' ') line = line.slice(0, -1);   // 줄 끝 공백은 폭에서 제외
      const tw = lineW(line);
      let cx = b.align === 'left' ? x + pad : b.align === 'right' ? x + w - pad - tw : x + (w - tw) / 2;
      const x0 = cx;
      line.forEach(c => { if (c.hl) { g.fillStyle = c.hl; g.fillRect(cx, ty - lh / 2, c.w + 0.5, lh); } cx += c.w; });
      cx = x0;
      line.forEach(c => { g.font = fontOf(c.bold); g.fillStyle = b.color; g.fillText(c.ch, cx, ty); cx += c.w; });
      if (b.underline && tw) { g.fillStyle = b.color; g.fillRect(x0, ty + fs * 0.45, tw, Math.max(1, fs / 14)); }
      ty += lh;
    });
  }

  // 이미지 구석 글자
  function caption(g, b, x, y, w, h, F) {
    if (!b.cap) return;
    const k = CELL / 40, fs = (b.capSize || 9) * k, m = 4 * k, px = 5 * k, py = 2 * k;
    g.font = `${F.r} ${fs}px ${F.css}`; g.textBaseline = 'middle'; g.textAlign = 'left';
    let txt = b.cap; const maxw = w - 2 * m - 2 * px;
    if (g.measureText(txt).width > maxw) { while (txt.length > 1 && g.measureText(txt + '…').width > maxw) txt = txt.slice(0, -1); txt += '…'; }
    const bw = Math.min(g.measureText(txt).width + 2 * px, w - 2 * m), bh = fs * 1.3 + 2 * py, p = b.capPos || 'br';
    const bx = p[1] === 'l' ? x + m : x + w - m - bw, by = p[0] === 't' ? y + m : y + h - m - bh;
    if (b.capBg !== false) { rr(g, bx, by, bw, bh, 3 * k); g.fillStyle = 'rgba(0,0,0,.45)'; g.fill(); }
    g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip();
    g.fillStyle = b.capColor || '#fff'; g.fillText(txt, bx + px, by + bh / 2); g.restore();
  }

  function dot(g, x, y, col, dw) {
    g.beginPath(); g.arc(x, y, 5 * CELL / 40, 0, Math.PI * 2);
    g.fillStyle = '#fff'; g.fill(); g.lineWidth = dw * CELL / 40; g.strokeStyle = col; g.stroke(); g.fillStyle = col;
  }

  function drawTimeline(g, b, x, y, w, h, F) {
    const k = CELL / 40, n = b.items.length, ds = b.dsz || 12, ts = b.tsz || 11, tg = b.tgap == null ? 9 : b.tgap, lw = b.lw || 2, dw = b.dw || 2, ls = (b.ls || 0) * k, lhm = (b.lh || 130) / 100;
    g.fillStyle = b.color; g.strokeStyle = b.color; g.textBaseline = 'middle'; g.textAlign = 'center';
    if (b.type === 'tl_h') {
      g.lineWidth = lw * k; g.beginPath(); g.moveTo(x + 6 * k, y + h / 2); g.lineTo(x + w - 6 * k, y + h / 2); g.stroke();
      b.items.forEach((it, i) => {
        const cx = x + PM.tlPos(b, i) / 100 * w, slot = w / n - 8 * k;
        dot(g, cx, y + h / 2, b.color, dw);
        g.font = `${F.b} ${ds * k}px ${F.css}`; put(g, it.d, cx, y + h / 2 - tg * k - ds * k * (lhm / 2), ls, 'center', slot);
        g.font = `${F.r} ${ts * k}px ${F.css}`;
        wrap(g, it.t, slot, ls).forEach((ln, j) => put(g, ln, cx, y + h / 2 + tg * k + (j + 0.5) * ts * k * lhm, ls, 'center'));
      });
    } else {
      const lx = x + 0.5 * CELL;
      g.lineWidth = lw * k; g.beginPath(); g.moveTo(lx, y + 6 * k); g.lineTo(lx, y + h - 6 * k); g.stroke();
      g.textAlign = 'left';
      b.items.forEach((it, i) => {
        const cy = y + PM.tlPos(b, i) / 100 * h, tx = x + (27 + tg) * k, slot = w - (27 + tg) * k - 0.2 * CELL;
        dot(g, lx, cy, b.color, dw);
        g.font = `${F.r} ${ts * k}px ${F.css}`;
        const lines = wrap(g, it.t, slot, ls), lh = ts * k * lhm, total = ds * k * lhm + lines.length * lh;
        let ty = cy - total / 2 + ds * k * lhm / 2;
        g.font = `${F.b} ${ds * k}px ${F.css}`; put(g, it.d, tx, ty, ls, 'left');
        g.font = `${F.r} ${ts * k}px ${F.css}`; ty += ds * k * lhm / 2 + lh / 2;
        lines.forEach(ln => { put(g, ln, tx, ty, ls, 'left'); ty += lh; });
      });
    }
    g.textAlign = 'left';
  }

  function rr(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  PM.renderCanvas = async function () {
    await PM.useFonts();                                 // 글꼴이 다 불러와진 뒤에 그림
    const s = PM.state, W = s.cols * CELL, H = s.rows * CELL;
    const cv = document.createElement('canvas'); cv.width = W * SCALE; cv.height = H * SCALE;
    const g = cv.getContext('2d'); g.scale(SCALE, SCALE);
    g.fillStyle = s.bg; g.fillRect(0, 0, W, H);
    if (s.bgType === 'grad') {                           // CSS linear-gradient 와 같은 방향·길이
      const a = s.bgAngle * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), L = Math.abs(W * dx) + Math.abs(H * dy);
      const gr = g.createLinearGradient(W / 2 - dx * L / 2, H / 2 - dy * L / 2, W / 2 + dx * L / 2, H / 2 + dy * L / 2);
      gr.addColorStop(0, s.bg); gr.addColorStop(1, s.bg2); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    } else if (s.bgType === 'image' && s.bgImg && PM.imgs[s.bgImg]) {
      const bi = await loadImg(PM.imgs[s.bgImg]); if (bi) cover(g, bi, 0, 0, W, H);
    }
    const gp = s.gap * CELL / 40, rad = s.radius * CELL / 40;
    for (const b of s.blocks) {
      const t = PM.TYPES[b.type], x = b.x * CELL + gp / 2, y = b.y * CELL + gp / 2, w = Math.max(4, b.w * CELL - gp), h = Math.max(4, b.h * CELL - gp);
      const bs = b.bs || 'solid', css = PM.cssBorder(bs), bub = !!t.bubble;
      const sw = b.bw ? Math.max(1, b.bw * CELL / 40) : 0, bw = !bub && css ? sw : 0;
      const shp = s.shadow * CELL / 40, shc = s.shadowColor || b.border;
      const fid = b.font || s.font, fam = { css: PM.fontCss(fid), r: PM.fontWeight(fid, false), b: PM.fontWeight(fid, true) };
      g.textAlign = 'left';
      if (bub) {                                         // 말풍선: 몸통+꼬리를 한 도형으로
        PM.bubbleDraw(g, b, x, y, w, h, rad, sw, CELL, s.shadow ? shp : 0, shc);
        const bd = PM.bubbleBody(b, w, h, CELL);
        drawText(g, b, x + bd.x, y + bd.y, bd.w, bd.h, fam);
        continue;
      }
      if (bs === 'soft') {                               // 은은한 그림자 (캔버스 그림자는 확대 배율을 따로 곱해야 함)
        g.save(); g.shadowColor = 'rgba(0,0,0,.16)'; g.shadowBlur = 0.3 * CELL * SCALE; g.shadowOffsetY = 0.08 * CELL * SCALE;
        rr(g, x, y, w, h, rad); g.fillStyle = b.fill; g.fill(); g.restore();
      } else if (s.shadow) { rr(g, x + shp, y + shp, w, h, rad); g.fillStyle = shc; g.fill(); }
      rr(g, x, y, w, h, rad); g.fillStyle = b.fill; g.fill();
      g.save(); rr(g, x + bw, y + bw, w - 2 * bw, h - 2 * bw, rad - bw); g.clip();
      const ix = x + bw, iy = y + bw, iw = w - 2 * bw, ih = h - 2 * bw;
      if (t.kind === 'text') drawText(g, b, ix, iy, iw, ih, fam);
      if (t.kind === 'timeline') drawTimeline(g, b, ix, iy, iw, ih, fam);
      if (t.kind === 'image') {
        if (b.imgKey) { const im = await loadImg(PM.imgs[b.imgKey]); if (im) cover(g, im, ix, iy, iw, ih, PM.cropOf(b)); }
        caption(g, b, ix, iy, iw, ih, fam);
      }
      if (t.kind === 'color') {
        const sp = (b.split || 75) / 100;
        if (b.imgKey) { const im = await loadImg(PM.imgs[b.imgKey]); if (im) { g.save(); g.beginPath(); g.rect(ix, iy, iw, ih * sp); g.clip(); cover(g, im, ix, iy, iw, ih * sp, PM.cropOf(b)); g.restore(); } }
        caption(g, b, ix, iy, iw, ih * sp, fam);
        const cols = b.colors.slice(0, b.count), cw = iw / cols.length;
        cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(ix + i * cw, iy + ih * sp, Math.ceil(cw), ih * (1 - sp) + 1); });
      }
      g.restore();
      if (bw) { rr(g, x + bw / 2, y + bw / 2, w - bw, h - bw, rad - bw / 2); g.lineWidth = bw; g.strokeStyle = b.border; g.stroke(); }
      else if (!css) PM.decoDraw(g, b, x, y, w, h, rad, sw, CELL);
    }
    return cv;
  };

  PM.exportPNG = async function () {
    PM.toast('이미지를 만드는 중입니다.');
    const cv = await PM.renderCanvas();
    const url = cv.toDataURL('image/png');
    const m = document.getElementById('modal');
    m.innerHTML = '';
    const card = document.createElement('div'); card.className = 'card';
    card.innerHTML = '<h2>PNG 미리보기</h2><p class="note">이미지를 길게 누르거나 오른쪽 클릭해서 저장하세요. 아래 버튼은 환경에 따라 막힐 수 있습니다.</p>';
    const im = document.createElement('img'); im.src = url; im.className = 'prev';
    const a = document.createElement('a'); a.href = url; a.download = 'pairtle.png'; a.textContent = 'PNG 다운로드'; a.className = 'btn';
    const c = document.createElement('button'); c.type = 'button'; c.className = 'btn ghost'; c.textContent = '닫기'; c.onclick = () => { m.hidden = true; };
    const bar = document.createElement('div'); bar.className = 'bar'; bar.append(a, c);
    card.append(im, bar); m.appendChild(card); m.hidden = false;
  };
})(window.PM);
