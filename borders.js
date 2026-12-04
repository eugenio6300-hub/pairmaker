/* borders.js - 테두리 디자인, 말풍선 모양 (화면과 PNG 저장이 같은 도형 식을 씀) */
window.PM = window.PM || {};
(function (PM) {
  PM.BORDERS = [
    { id: 'solid', name: '실선' },
    { id: 'double', name: '이중선' },
    { id: 'inset', name: '안쪽 선' },
    { id: 'dashed', name: '점선' },
    { id: 'corner', name: '모서리' },
    { id: 'bar', name: '포인트 바' },
    { id: 'underline', name: '밑줄' },
    { id: 'soft', name: '은은한 그림자' },
    { id: 'none', name: '없음' }
  ];
  // 브라우저 테두리를 그대로 쓰는 종류 (그 외는 SVG 로 직접 그림)
  PM.cssBorder = bs => bs === 'solid' || !bs;

  const n = v => Math.round(v * 100) / 100;
  // 둥근 사각형 경로 (SVG path 문자열)
  PM.rrd = function (x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    return `M${n(x + r)} ${n(y)}H${n(x + w - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x)} ${n(y + h - r)}V${n(y + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + r)} ${n(y)}Z`;
  };

  // 테두리 장식 도형 목록. w,h = 블록 크기(px), r = 둥글기, sw = 선 굵기, c = 칸 크기
  // 반환: [{d, stroke|fill: 색, sw, alpha, clip}]
  PM.decoItems = function (bs, w, h, r, sw, col, c) {
    if (!sw && bs !== 'soft') return [];
    const it = [], hs = sw / 2;
    const line = (d, width, alpha, dash) => it.push({ d, stroke: col, sw: width, alpha: alpha == null ? 1 : alpha, dash });
    if (bs === 'dashed') {
      line(PM.rrd(hs, hs, w - sw, h - sw, r - hs), sw, 1, [sw * 3, sw * 2.2]);
    } else if (bs === 'double') {
      line(PM.rrd(hs, hs, w - sw, h - sw, r - hs), sw);
      const g = sw * 3 + 1, s2 = Math.max(1, sw * 0.7);
      line(PM.rrd(g + s2 / 2, g + s2 / 2, w - 2 * g - s2, h - 2 * g - s2, r - g), s2);
    } else if (bs === 'inset') {
      line(PM.rrd(hs, hs, w - sw, h - sw, r - hs), sw);
      const g = Math.max(sw * 3, 0.14 * c), s2 = Math.max(1, sw * 0.5);
      line(PM.rrd(g, g, w - 2 * g, h - 2 * g, Math.max(0, r - g)), s2, 0.55);
    } else if (bs === 'corner') {
      const L = Math.min(0.3 * c, w / 3, h / 3), q = Math.min(r, L), s2 = sw * 1.6, o = s2 / 2;
      const x0 = o, y0 = o, x1 = w - o, y1 = h - o;
      line(`M${n(x0)} ${n(y0 + L)}V${n(y0 + q)}A${n(q)} ${n(q)} 0 0 1 ${n(x0 + q)} ${n(y0)}H${n(x0 + L)}` +
           `M${n(x1 - L)} ${n(y0)}H${n(x1 - q)}A${n(q)} ${n(q)} 0 0 1 ${n(x1)} ${n(y0 + q)}V${n(y0 + L)}` +
           `M${n(x1)} ${n(y1 - L)}V${n(y1 - q)}A${n(q)} ${n(q)} 0 0 1 ${n(x1 - q)} ${n(y1)}H${n(x1 - L)}` +
           `M${n(x0 + L)} ${n(y1)}H${n(x0 + q)}A${n(q)} ${n(q)} 0 0 1 ${n(x0)} ${n(y1 - q)}V${n(y1 - L)}`, s2);
    } else if (bs === 'bar') {
      const bw = Math.max(sw * 3, 0.1 * c);
      it.push({ d: `M0 0H${n(bw)}V${n(h)}H0Z`, fill: col, alpha: 1, clip: PM.rrd(0, 0, w, h, r) });
      line(PM.rrd(hs, hs, w - sw, h - sw, r - hs), Math.max(1, sw * 0.5), 0.35);
    } else if (bs === 'underline') {
      const s2 = sw * 1.6, x0 = Math.min(r, w / 4), y = h - s2 / 2;
      line(`M${n(x0)} ${n(y)}H${n(w - x0)}`, s2);
    }
    return it;
  };

  // 화면용: 위 도형들을 SVG 요소로
  PM.decoSvg = function (b, w, h, r, sw, c) {
    const items = PM.decoItems(b.bs, w, h, r, sw, b.border, c);
    if (!items.length) return null;
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'deco'); s.setAttribute('width', w); s.setAttribute('height', h); s.setAttribute('viewBox', `0 0 ${w} ${h}`);
    items.forEach((o, i) => {
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', o.d);
      if (o.fill) p.setAttribute('fill', o.fill); else { p.setAttribute('fill', 'none'); p.setAttribute('stroke', o.stroke); p.setAttribute('stroke-width', o.sw); if (o.dash) p.setAttribute('stroke-dasharray', o.dash.join(' ')); }
      if (o.alpha !== 1) p.setAttribute('opacity', o.alpha);
      if (o.clip) {
        const id = 'cp' + b.id + i, cp = document.createElementNS(NS, 'clipPath'), cpp = document.createElementNS(NS, 'path');
        cp.setAttribute('id', id); cpp.setAttribute('d', o.clip); cp.appendChild(cpp); s.appendChild(cp); p.setAttribute('clip-path', `url(#${id})`);
      }
      s.appendChild(p);
    });
    return s;
  };

  // PNG 저장용
  PM.decoDraw = function (g, b, x, y, w, h, r, sw, c) {
    PM.decoItems(b.bs, w, h, r, sw, b.border, c).forEach(o => {
      g.save(); g.translate(x, y); g.globalAlpha = o.alpha;
      if (o.clip) g.clip(new Path2D(o.clip));
      const p = new Path2D(o.d);
      if (o.fill) { g.fillStyle = o.fill; g.fill(p); } else { g.strokeStyle = o.stroke; g.lineWidth = o.sw; g.setLineDash(o.dash || []); g.stroke(p); }
      g.restore();
    });
  };

  /* ---------- 말풍선 ---------- */
  PM.TAILS = [['tl', '위 왼쪽'], ['tc', '위 가운데'], ['tr', '위 오른쪽'], ['bl', '아래 왼쪽'], ['bc', '아래 가운데'], ['br', '아래 오른쪽']];

  // 말풍선 외곽선 경로(꼬리가 아래쪽인 모양). 위쪽 꼬리는 세로로 뒤집어서 씀.
  PM.bubblePath = function (w, h, r, sw, c, pos) {
    const th = Math.min(0.42 * c, h * 0.34), hs = sw / 2;
    const x0 = hs, x1 = w - hs, y0 = hs, y1 = h - th;
    r = Math.max(0, Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2));
    const tw = Math.min(0.46 * c, (x1 - x0) * 0.4), side = pos[1];
    let xb = side === 'l' ? r + tw / 2 + 0.12 * c : side === 'r' ? w - r - tw / 2 - 0.12 * c : w / 2;
    xb = Math.min(w - tw / 2 - hs - 1, Math.max(tw / 2 + hs + 1, xb));
    const xt = xb + (side === 'l' ? -0.1 : side === 'r' ? 0.1 : 0) * c, tip = h - hs;
    return `M${n(x0 + r)} ${n(y0)}H${n(x1 - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x1)} ${n(y0 + r)}V${n(y1 - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x1 - r)} ${n(y1)}` +
           `H${n(xb + tw / 2)}L${n(xt)} ${n(tip)}L${n(xb - tw / 2)} ${n(y1)}H${n(x0 + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x0)} ${n(y1 - r)}V${n(y0 + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x0 + r)} ${n(y0)}Z`;
  };

  // 화면용 SVG (그림자 포함)
  PM.bubbleSvg = function (b, w, h, r, sw, c, shadow, shColor) {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'deco bub'); s.setAttribute('width', w); s.setAttribute('height', h); s.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const up = (b.tail || 'bl')[0] === 't', d = PM.bubblePath(w, h, r, sw, c, b.tail || 'bl');
    const flip = up ? `translate(0 ${h}) scale(1 -1)` : '';
    if (shadow) {
      const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `translate(${shadow} ${shadow}) ${flip}`);
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('fill', shColor); g.appendChild(p); s.appendChild(g);
    }
    const g2 = document.createElementNS(NS, 'g'); if (flip) g2.setAttribute('transform', flip);
    const p2 = document.createElementNS(NS, 'path'); p2.setAttribute('d', d); p2.setAttribute('fill', b.fill);
    if (sw) { p2.setAttribute('stroke', b.border); p2.setAttribute('stroke-width', sw); p2.setAttribute('stroke-linejoin', 'round'); }
    g2.appendChild(p2); s.appendChild(g2);
    return s;
  };

  PM.bubbleDraw = function (g, b, x, y, w, h, r, sw, c, shadow, shColor) {
    const up = (b.tail || 'bl')[0] === 't', p = new Path2D(PM.bubblePath(w, h, r, sw, c, b.tail || 'bl'));
    const put = (dx, dy, fn) => { g.save(); g.translate(x + dx, y + dy); if (up) { g.translate(0, h); g.scale(1, -1); } fn(); g.restore(); };
    if (shadow) put(shadow, shadow, () => { g.fillStyle = shColor; g.fill(p); });
    put(0, 0, () => { g.fillStyle = b.fill; g.fill(p); if (sw) { g.strokeStyle = b.border; g.lineWidth = sw; g.lineJoin = 'round'; g.stroke(p); } });
  };

  // 말풍선에서 글이 들어가는 몸통 영역 (블록 안 좌표)
  PM.bubbleBody = function (b, w, h, c) {
    const th = Math.min(0.42 * c, h * 0.34), up = (b.tail || 'bl')[0] === 't';
    return { x: 0, y: up ? th : 0, w, h: h - th };
  };
})(window.PM);
