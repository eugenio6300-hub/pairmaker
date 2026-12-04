/* intro.js - 처음 들어오면 뜨는 옆으로 넘겨보는 안내 팝업 (스와이프 / 화살표 / 점) */
window.PM = window.PM || {};
(function (PM) {
  const KEY = 'pairtle-intro';
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  const SHEET = '<div class="isheet"><i class="s1">캐릭터 이름</i><i class="s2"></i><i class="s3"><b></b><b></b><b></b></i><i class="s4">안녕!</i><i class="s5"><u></u><em><s style="background:#e76f51"></s><s style="background:#e9c46a"></s><s style="background:#2a9d8f"></s><s style="background:#264653"></s></em></i><i class="s6"><span></span><span></span><span></span></i></div>';

  const SLIDES = [
    '<h2 class="ih">프로필 시트,<br>앱 없이<br><em>폰으로</em> 뚝딱</h2><p class="ibadge">별도의 편집 프로그램 없이, 모바일로 편하게</p><div class="irow">' + SHEET + '<ul class="ichk"><li>설치 없음</li><li>가입 없음</li><li>손가락으로 드래그</li><li>PNG로 바로 저장</li></ul></div>',
    '<span class="ik">HOW TO</span><h2 class="ih">4단계면 끝</h2><ol class="istep">' +
      [['격자를 드래그해 칸 고르기', '원하는 크기만큼 쓱 끌면 블록이 만들어져요.'], ['블록 종류 고르기', '이미지 · 텍스트 · 말풍선 · 타임라인 · 포인트 컬러'], ['꾸미기', '색, 글꼴, 테두리, 그림자를 눌러서 바꿔요.'], ['PNG로 저장', '완성한 시트를 이미지로 저장해 바로 공유해요.']]
        .map((s, i) => '<li><span class="in">' + (i + 1) + '</span><div><b>' + s[0] + '</b><small>' + s[1] + '</small></div></li>').join('') +
      '</ol><p class="inote">모바일에서도 같은 순서예요. 손가락으로 끌고, 누르고, 저장하면 끝.</p>',
    '<span class="ik">MORE</span><h2 class="ih">이런 것도 돼요</h2><div class="icards"><div><b>테마 · 테두리</b><small>10가지 테마와 9가지 테두리, 글꼴로 분위기를 바꿔요.</small></div><div><b>이미지 자르기</b><small>칸 안에서 위치와 확대를 맞추고, 구석에 커미션 출처도 적어요.</small></div></div>' +
      '<div class="iseed"><span class="ik">NEW</span><b>디자인 시드</b><p>남이 만든 디자인의 코드나 링크를 붙여넣으면 바로 불러와요. 이미지는 빼고 틀만 담겨서, 내 이미지로 채우면 돼요.</p><code>PM1.zZbfa9NQFMf_lXD2…</code></div>'
  ];

  PM.showIntro = function () {
    if (document.getElementById('intro')) return;
    const ov = mk('div', 'intro'); ov.id = 'intro'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '페어캔버스 사용 안내');
    const card = mk('div', 'icard');
    const head = mk('div', 'ihead', '<span><b>pair canvas</b> 페어캔버스</span>');
    const x = mk('button', 'ix', '건너뛰기'); x.type = 'button'; head.appendChild(x);
    const track = mk('div', 'itrack'); track.tabIndex = 0;
    SLIDES.forEach(h => track.appendChild(mk('section', 'islide', '<div class="iin">' + h + '</div>')));
    const foot = mk('div', 'ifoot');
    const prev = mk('button', 'inav', '이전'), next = mk('button', 'inav pri', '다음'), dots = mk('div', 'idots');
    prev.type = next.type = 'button';
    SLIDES.forEach((_, i) => { const d = mk('button', 'idot'); d.type = 'button'; d.setAttribute('aria-label', (i + 1) + '번째 안내'); d.onclick = () => go(i); dots.appendChild(d); });
    foot.append(prev, dots, next);
    card.append(head, track, foot); ov.appendChild(card); document.body.appendChild(ov);

    let cur = 0;
    const W = () => track.clientWidth;
    function paint() {
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i === cur));
      prev.style.visibility = cur ? 'visible' : 'hidden';
      next.textContent = cur === SLIDES.length - 1 ? '시작하기' : '다음';
    }
    function go(i) { cur = Math.max(0, Math.min(SLIDES.length - 1, i)); track.scrollTo({ left: cur * W(), behavior: 'smooth' }); paint(); }
    function close() { try { localStorage.setItem(KEY, '1'); } catch (e) { } ov.remove(); document.removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(cur + 1); else if (e.key === 'ArrowLeft') go(cur - 1); }
    track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / W()); if (i !== cur) { cur = i; paint(); } });
    prev.onclick = () => go(cur - 1);
    next.onclick = () => cur === SLIDES.length - 1 ? close() : go(cur + 1);
    x.onclick = close;
    ov.addEventListener('pointerdown', e => { if (e.target === ov) close(); });
    document.addEventListener('keydown', key);
    paint(); next.focus();
  };

  // 처음 방문했을 때만 자동으로 띄움 (시드 링크로 들어온 경우는 시드 창이 먼저)
  PM.maybeIntro = function () {
    if ((location.hash || '').indexOf('#seed=') === 0) return;
    let seen = false; try { seen = localStorage.getItem(KEY) === '1'; } catch (e) { }
    if (!seen) PM.showIntro();
  };
})(window.PM);
