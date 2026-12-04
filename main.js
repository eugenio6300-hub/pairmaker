/* main.js - 상단 버튼, 저장/불러오기, 단축키, 시작 */
(function (PM) {
  const $ = id => document.getElementById(id);

  function jsonModal() {
    const m = $('modal'); m.innerHTML = '';
    const data = JSON.stringify({ state: PM.state, imgs: PM.imgs, palette: PM.palette });
    const card = document.createElement('div'); card.className = 'card';
    card.innerHTML = '<h2>저장 / 불러오기</h2><p class="note">아래 내용을 복사해 두면 나중에 붙여넣어 불러올 수 있습니다. 브라우저에도 자동 저장됩니다.</p>';
    const ta = document.createElement('textarea'); ta.value = data; ta.rows = 8; ta.id = 'jsonbox';
    const bar = document.createElement('div'); bar.className = 'bar';
    const copy = btn('복사', () => { ta.select(); try { navigator.clipboard.writeText(ta.value).then(() => PM.toast('복사했습니다.')).catch(() => document.execCommand('copy')); } catch (e) { document.execCommand('copy'); } });
    const load = btn('붙여넣은 내용 불러오기', () => {
      try {
        const d = JSON.parse(ta.value);
        if (!d.state || !Array.isArray(d.state.blocks)) throw 0;
        PM.imgs = d.imgs || {}; (d.palette || []).slice().reverse().forEach(PM.useColor); PM.load(d.state); PM.renderAll(); PM.commit(); m.hidden = true; PM.toast('불러왔습니다.');
      } catch (e) { PM.toast('올바른 저장 내용이 아닙니다.'); }
    });
    const close = btn('닫기', () => { m.hidden = true; }, true);
    bar.append(copy, load, close); card.append(ta, bar); m.appendChild(card); m.hidden = false;
  }


  // 디자인 시드: 코드/링크로 공유, 남이 준 코드 불러오기
  function copyText(t, ok) {
    const done = () => PM.toast(ok);
    try { navigator.clipboard.writeText(t).then(done).catch(() => { fallback(); }); } catch (e) { fallback(); }
    function fallback() { const x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); done(); } catch (e) { PM.toast('복사하지 못했어요. 직접 선택해서 복사해 주세요.'); } x.remove(); }
  }
  function seedModal(preset) {
    const m = $('modal'); m.innerHTML = '';
    const card = document.createElement('div'); card.className = 'card';
    card.innerHTML = '<h2>디자인 시드</h2><p class="note">디자인을 짧은 코드나 링크로 나누고, 받은 코드를 붙여넣어 바로 불러올 수 있어요. 이미지는 담기지 않고, 이미지 칸은 비어 있는 상태로 열려요.</p><h3>내 디자인 공유하기</h3>';
    const out = document.createElement('textarea'); out.rows = 3; out.readOnly = true; out.placeholder = '코드를 만드는 중…';
    const bar = document.createElement('div'); bar.className = 'bar';
    let code = '';
    PM.seedEncode().then(c => { code = c; out.value = c; link.disabled = cp.disabled = false; const n = PM.seedLink(c).length; if (n > 6000) note.textContent = '링크가 길어서 일부 앱에서 잘릴 수 있어요. 이럴 땐 코드 복사로 나눠 주세요.'; }).catch(() => { out.placeholder = '코드를 만들지 못했어요.'; });
    const cp = btn('코드 복사', () => copyText(code, '코드를 복사했어요.')); cp.disabled = true;
    const link = btn('링크 복사', () => copyText(PM.seedLink(code), '링크를 복사했어요.'), true); link.disabled = true;
    const note = document.createElement('p'); note.className = 'note';
    bar.append(cp, link);
    const h2 = document.createElement('h3'); h2.textContent = '받은 시드 불러오기';
    const inp = document.createElement('textarea'); inp.rows = 3; inp.placeholder = '받은 코드나 링크를 여기에 붙여넣으세요'; if (preset) inp.value = preset;
    const warn = document.createElement('p'); warn.className = 'note'; warn.innerHTML = '<span class="warn">지금 작업이 바뀌어요.</span> 필요하면 먼저 저장해 두세요. 실행 취소로 되돌릴 수도 있어요.';
    const bar2 = document.createElement('div'); bar2.className = 'bar';
    const go = btn('불러오기', () => {
      PM.seedDecode(inp.value).then(s => { PM.seedApply(s); m.hidden = true; PM.toast('시드를 불러왔어요. 이미지 칸은 두 번 눌러 채워 보세요.'); })
        .catch(e => PM.toast(e && e.message && /이 브라우저|디자인|시드/.test(e.message) ? e.message : '올바른 시드가 아니에요.'));
    });
    bar2.append(go, btn('닫기', () => { m.hidden = true; }, true));
    card.append(out, bar, note, h2, inp, warn, bar2); m.appendChild(card); m.hidden = false;
  }
  // 주소에 #seed= 가 있으면 불러올지 물어봄
  function seedFromHash() {
    const h = location.hash || '';
    if (h.indexOf('#seed=') !== 0) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    seedModal(h.slice(6));
  }

  // 초기화: 한 번 경고 후 백지로
  function resetModal() {
    const mo = $('modal'); mo.innerHTML = '';
    const card = document.createElement('div'); card.className = 'card';
    card.innerHTML = '<h2>전부 지우고 백지로 만들까요?</h2><p class="note"><span class="warn">모든 블록과 이미지가 삭제됩니다.</span> 크기와 테마는 유지됩니다. 실행 취소로 되돌릴 수 있지만, 새로고침하면 어려우니 필요하면 먼저 저장해 두세요.</p>';
    const bar = document.createElement('div'); bar.className = 'bar';
    const ok = btn('초기화', () => {
      const s = PM.state;
      PM.load(Object.assign({}, s, { blocks: [] }));
      PM.applyLook(); PM.renderAll(); PM.commit(); mo.hidden = true; PM.toast('백지로 초기화했습니다.');
    });
    ok.style.background = 'var(--danger)'; ok.style.borderColor = 'var(--danger)';
    bar.append(ok, btn('취소', () => { mo.hidden = true; }, true));
    card.appendChild(bar); mo.appendChild(card); mo.hidden = false;
  }

  function btn(text, fn, ghost) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (ghost ? ' ghost' : ''); b.textContent = text; b.onclick = fn; return b;
  }

  // 빠진 파일이 있으면 화면에 알려 줌 (GitHub에 일부 파일만 올렸을 때)
  function checkFiles() {
    const need = { 'state.js': PM.TYPES, 'grid.js': PM.initGrid, 'templates.js': PM.STYLES, 'inspector.js': PM.renderInspector, 'export.js': PM.exportPNG, 'fonts.js': PM.FONTS, 'touch.js': PM.initTouch, 'crop.js': PM.cropModal, 'rich.js': PM.toggleFmt, 'borders.js': PM.decoSvg, 'seed.js': PM.seedEncode, 'intro.js': PM.showIntro };
    const miss = Object.keys(need).filter(k => !need[k]);
    if (!miss.length) return true;
    const d = document.createElement('div'); d.className = 'missing';
    d.textContent = '파일이 빠졌거나 예전 버전입니다: ' + miss.join(', ') + ' — 저장소에 18개 파일(특히 index.html)을 모두 다시 올려 주세요.';
    document.body.prepend(d);
    return false;
  }

  PM.init = function () {
    if (!checkFiles()) return;
    if (!PM.restore()) PM.load(PM.demo());
    PM.hist = []; PM.hi = -1;
    PM.initGrid(); PM.initFile(); PM.initTouch();
    PM.renderAll(); PM.commit(); PM.useFonts();

    const apply = () => PM.resizeGrid(+$('cols').value, +$('rows').value);
    $('cols').addEventListener('change', apply); $('rows').addEventListener('change', apply);
    $('undo').onclick = PM.undo; $('redo').onclick = PM.redo;
    $('png').onclick = PM.exportPNG; $('json').onclick = jsonModal;
    $('reset').onclick = resetModal; $('seed').onclick = () => seedModal();
    $('help').onclick = PM.showIntro;
    seedFromHash(); PM.maybeIntro(); window.addEventListener('hashchange', seedFromHash);
    try { PM.showGrid = localStorage.getItem('pairtle-grid') !== 'off'; } catch (e) { PM.showGrid = true; }
    const gt = () => { $('gridtgl').textContent = PM.showGrid ? '격자선 끄기' : '격자선 켜기'; };
    $('gridtgl').onclick = () => { PM.showGrid = !PM.showGrid; try { localStorage.setItem('pairtle-grid', PM.showGrid ? 'on' : 'off'); } catch (e) { } gt(); PM.paintBg(); };
    gt(); PM.paintBg();
    document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => PM.delLine(b.dataset.del));
    document.querySelectorAll('[data-add]').forEach(b => b.onclick = () => PM.addLine(b.dataset.add));
    $('sample').onclick = () => { PM.load(PM.demo()); PM.renderAll(); PM.commit(); };
    $('sheetbtn').onclick = () => $('panel').classList.toggle('collapsed');
    $('modal').addEventListener('pointerdown', e => { if (e.target === $('modal')) $('modal').hidden = true; });

    document.addEventListener('keydown', e => {
      const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); e.shiftKey ? PM.redo() : PM.undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); PM.redo(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing) { e.preventDefault(); PM.deleteSel(); }
      else if (e.key === 'Escape') { PM.hideMenu(); $('modal').hidden = true; }
    });
  };
  window.addEventListener('DOMContentLoaded', PM.init);
})(window.PM);
