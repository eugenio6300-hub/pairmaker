/* crop.js - 이미지 자르기(확대 + 위치) 창 */
window.PM = window.PM || {};
(function (PM) {
  // 이미지 요소에 자르기 값을 적용 (화면과 PNG 저장이 같은 결과가 되도록 같은 식을 씀)
  PM.applyCrop = function (img, c) {
    const o = `${c.x * 100}% ${c.y * 100}%`;
    img.style.objectPosition = o; img.style.transformOrigin = o;
    img.style.transform = c.z > 1 ? `scale(${c.z})` : '';
  };

  PM.cropModal = function (b) {
    if (!b || !b.imgKey || !PM.imgs[b.imgKey]) return;
    const m = document.getElementById('modal'); m.innerHTML = '';
    const card = document.createElement('div'); card.className = 'card';
    card.innerHTML = '<h2>이미지 자르기</h2><p class="note">사진을 끌어서 위치를 맞추고, 슬라이더로 확대하세요. 보이는 부분이 그대로 블록에 들어갑니다.</p>';
    const kind = PM.TYPES[b.type].kind;
    const ar = b.w / (b.h * (kind === 'color' ? (b.split || 75) / 100 : 1));
    const MAXW = Math.min(360, innerWidth - 80), MAXH = Math.min(320, innerHeight * 0.45);
    let W = MAXW, H = W / ar; if (H > MAXH) { H = MAXH; W = H * ar; }
    const box = document.createElement('div'); box.className = 'cropbox'; box.style.width = W + 'px'; box.style.height = H + 'px';
    const img = document.createElement('img'); img.src = PM.imgs[b.imgKey]; img.draggable = false; box.appendChild(img);
    const c = PM.cropOf(b); b.crop = c;
    const paint = () => { PM.applyCrop(img, c); PM.renderBlocks(); };
    paint();

    let drag = null;
    box.addEventListener('pointerdown', e => { drag = { px: e.clientX, py: e.clientY, x: c.x, y: c.y }; box.setPointerCapture(e.pointerId); e.preventDefault(); });
    box.addEventListener('pointermove', e => {
      if (!drag || !img.naturalWidth) return;
      const s0 = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const slackX = img.naturalWidth * s0 * c.z - W, slackY = img.naturalHeight * s0 * c.z - H;
      if (slackX > 0.5) c.x = Math.min(1, Math.max(0, drag.x - (e.clientX - drag.px) / slackX));
      if (slackY > 0.5) c.y = Math.min(1, Math.max(0, drag.y - (e.clientY - drag.py) / slackY));
      paint();
    });
    const end = () => { if (drag) { drag = null; PM.commit(); } };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);

    const zr = document.createElement('input'); zr.type = 'range'; zr.min = 1; zr.max = 4; zr.step = 0.05; zr.value = c.z;
    const zo = document.createElement('output'); zo.textContent = Math.round(c.z * 100) + '%';
    zr.addEventListener('input', () => { c.z = +zr.value; zo.textContent = Math.round(c.z * 100) + '%'; paint(); PM.commitSoon(); });
    const zrow = document.createElement('div'); zrow.className = 'row'; zrow.innerHTML = '<span>확대</span>';
    const wrap = document.createElement('span'); wrap.className = 'rng'; wrap.append(zr, zo); zrow.appendChild(wrap);

    const bar = document.createElement('div'); bar.className = 'bar';
    const done = document.createElement('button'); done.type = 'button'; done.className = 'btn'; done.textContent = '완료';
    done.onclick = () => { m.hidden = true; PM.commit(); };
    const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'btn ghost'; reset.textContent = '처음 상태로';
    reset.onclick = () => { c.z = 1; c.x = 0.5; c.y = 0.5; zr.value = 1; zo.textContent = '100%'; paint(); PM.commit(); };
    bar.append(done, reset);
    card.append(box, zrow, bar); m.appendChild(card); m.hidden = false;
  };
})(window.PM);
