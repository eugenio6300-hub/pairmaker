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

  function btn(text, fn, ghost) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (ghost ? ' ghost' : ''); b.textContent = text; b.onclick = fn; return b;
  }

  // 빠진 파일이 있으면 화면에 알려 줌 (GitHub에 일부 파일만 올렸을 때)
  function checkFiles() {
    const need = { 'state.js': PM.TYPES, 'grid.js': PM.initGrid, 'templates.js': PM.STYLES, 'inspector.js': PM.renderInspector, 'export.js': PM.exportPNG, 'fonts.js': PM.FONTS, 'touch.js': PM.initTouch };
    const miss = Object.keys(need).filter(k => !need[k]);
    if (!miss.length) return true;
    const d = document.createElement('div'); d.className = 'missing';
    d.textContent = '파일이 빠졌거나 예전 버전입니다: ' + miss.join(', ') + ' — 저장소에 11개 파일(특히 index.html)을 모두 다시 올려 주세요.';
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
    $('reset').onclick = () => { PM.imgs = {}; PM.load({ cols: 8, rows: 10, blocks: [], theme: PM.state.theme, style: PM.state.style, custom: PM.state.custom }); PM.applyLook(); PM.renderAll(); PM.commit(); PM.toast('빈 화면으로 시작합니다.'); };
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
