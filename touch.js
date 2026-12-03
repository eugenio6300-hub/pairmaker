/* touch.js - 확대/축소와 두 손가락 제스처 (모바일에서 드래그 선택과 충돌하지 않게 분리) */
window.PM = window.PM || {};
(function (PM) {
  const $ = id => document.getElementById(id);
  PM.zoom = 1;

  // 확대/축소. 화면 좌표 (fx, fy) 아래에 있던 칸이 그 자리에 머물도록 스크롤을 맞춤
  PM.setZoom = function (z, fx, fy) {
    z = Math.min(4, Math.max(0.5, z));
    const st = $('stage'), b = $('board');
    const r = b.getBoundingClientRect(), old = PM.cell();
    const cx = (fx - r.left) / old, cy = (fy - r.top) / old;
    PM.zoom = z; PM.layout(); PM.renderBlocks();
    const n = b.getBoundingClientRect(), c = PM.cell();
    if (fx != null) { st.scrollLeft += n.left + cx * c - fx; st.scrollTop += n.top + cy * c - fy; }
    $('zoomVal').textContent = Math.round(z * 100) + '%';
  };

  PM.initTouch = function () {
    const st = $('stage'), pts = new Map();
    let gesture = null;

    const center = () => { const a = [...pts.values()]; return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) }; };

    // 캡처 단계에서 먼저 받아서, 두 손가락이면 격자의 드래그 동작을 막는다
    st.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        PM.abortDrag();
        const c = center(); gesture = { x: c.x, y: c.y, d: c.d, zoom: PM.zoom };
      }
      if (gesture) e.stopPropagation();
    }, true);

    st.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!gesture || pts.size < 2) return;
      e.stopPropagation(); e.preventDefault();
      const c = center();
      st.scrollLeft -= c.x - gesture.x; st.scrollTop -= c.y - gesture.y;   // 두 손가락 이동 = 스크롤
      gesture.x = c.x; gesture.y = c.y;
      const z = gesture.zoom * c.d / gesture.d;                            // 벌리기/모으기 = 확대/축소
      if (Math.abs(z - PM.zoom) > 0.02) PM.setZoom(z, c.x, c.y);
    }, true);

    const up = e => {
      if (!pts.delete(e.pointerId)) return;
      if (gesture) { e.stopPropagation(); if (pts.size === 0) gesture = null; }
    };
    st.addEventListener('pointerup', up, true);
    st.addEventListener('pointercancel', up, true);

    $('zoomIn').onclick = () => { const r = st.getBoundingClientRect(); PM.setZoom(PM.zoom * 1.25, r.left + r.width / 2, r.top + r.height / 2); };
    $('zoomOut').onclick = () => { const r = st.getBoundingClientRect(); PM.setZoom(PM.zoom / 1.25, r.left + r.width / 2, r.top + r.height / 2); };
    $('zoomVal').onclick = () => { PM.zoom = 1; PM.layout(); PM.renderBlocks(); $('zoomVal').textContent = '100%'; st.scrollLeft = st.scrollTop = 0; };
  };
})(window.PM);
