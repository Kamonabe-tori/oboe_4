// Hashimoto lab OB/OG Reunion — top page interactions

// ------------------------------------------------------------------
// ↓↓↓ 出欠席のGoogleフォームのURLをここに貼り付けてください ↓↓↓
//     例: 'https://forms.gle/XXXXXXXXXXXX'
//     「出欠席はこちら」ボタン（3か所）が、このURLを別タブで開きます。
//     空のままだと、ボタンは動きません（追従ボタンは表示されません）。
// ------------------------------------------------------------------
const RSVP_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSdB7fPrpxDxqkEPSSctg5ylg23AtcGsHmo3C2v9uE4PL7k0Dg/viewform?usp=dialog';

(function () {
  if (!RSVP_FORM_URL) return;
  document.querySelectorAll('.js-rsvp-link').forEach((a) => {
    a.href = RSVP_FORM_URL;
    a.target = '_blank';
    a.rel = 'noopener';
  });

  // 追従ボタン：ヒーローを過ぎてから表示し、最下部の案内エリアが見えたら隠す
  const fab = document.getElementById('rsvpFab');
  const hero = document.querySelector('.hero');
  const cta = document.querySelector('.cta-band');
  if (!fab || !hero || !cta || !('IntersectionObserver' in window)) return;
  let heroVisible = true;
  let ctaVisible = false;
  const update = () => fab.classList.toggle('is-visible', !heroVisible && !ctaVisible);
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const visible = en.intersectionRatio > 0.15;
      if (en.target === hero) heroVisible = visible;
      if (en.target === cta) ctaVisible = visible;
    });
    update();
  }, { threshold: [0, 0.15, 0.5, 1] });
  io.observe(hero);
  io.observe(cta);
})();

// ヒーローの流れる写真：ホバーで一時停止
(function () {
  document.querySelectorAll('.hero-row').forEach((row) => {
    row.addEventListener('mouseenter', () => { row.style.animationPlayState = 'paused'; });
    row.addEventListener('mouseleave', () => { row.style.animationPlayState = 'running'; });
  });
})();

// 思い出ギャラリー
//  - PC      : ゆっくり自動スクロール（ホバー／ドラッグ中は停止）
//  - スマホ  : 自動スクロールなし。1枚ずつスワイプ（CSSのスナップ）＋「3 / 12」表示
//  - 共通    : 写真をタップ／クリックで拡大表示
document.addEventListener('DOMContentLoaded', () => {
  const film = document.querySelector('.js-film');
  if (!film) return;

  const items = Array.from(film.querySelectorAll('.film-item'));
  const counter = document.getElementById('filmCounter');
  const mobileMQ = window.matchMedia('(max-width: 600px)');

  const SPEED = 1.2;          // PCの自動スクロール速度
  let pos = film.scrollLeft;  // 小数を保持（scrollLeftは丸められるため）
  let isDown = false;         // ドラッグ／タッチ中
  let isHover = false;
  let moved = 0;              // ドラッグ量（クリックとの判別用）
  let startX = 0;
  let startScroll = 0;
  let touchTimer = null;

  // ---------- 自動スクロール（PCのみ） ----------
  const autoScroll = () => {
    if (!mobileMQ.matches && !isDown && !isHover) {
      pos += SPEED;
      if (pos >= film.scrollWidth - film.clientWidth) pos = 0;
      film.scrollLeft = pos;
    }
    requestAnimationFrame(autoScroll);
  };
  requestAnimationFrame(autoScroll);

  // ---------- PC：マウスドラッグ ----------
  film.addEventListener('mousedown', (e) => {
    if (mobileMQ.matches) return;
    isDown = true;
    moved = 0;
    startX = e.pageX;
    startScroll = film.scrollLeft;
    film.classList.add('is-dragging');
  });
  window.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    const dx = e.pageX - startX;
    moved = Math.max(moved, Math.abs(dx));
    film.scrollLeft = startScroll - dx * 1.5;
  });
  window.addEventListener('mouseup', () => {
    if (!isDown) return;
    isDown = false;
    pos = film.scrollLeft;
    film.classList.remove('is-dragging');
  });
  film.addEventListener('mouseenter', () => { isHover = true; });
  film.addEventListener('mouseleave', () => { isHover = false; pos = film.scrollLeft; });
  film.addEventListener('dragstart', (e) => e.preventDefault());

  // ---------- タブレットなど（600px超のタッチ端末） ----------
  film.addEventListener('touchstart', () => {
    clearTimeout(touchTimer);
    isDown = true;
  }, { passive: true });
  const endTouch = () => {
    clearTimeout(touchTimer);
    touchTimer = setTimeout(() => { isDown = false; pos = film.scrollLeft; }, 1500);
  };
  film.addEventListener('touchend', endTouch, { passive: true });
  film.addEventListener('touchcancel', endTouch, { passive: true });

  // ---------- カウンター「3 / 12」 ----------
  const updateCounter = () => {
    if (!counter || items.length < 2) return;
    const base = items[0].offsetLeft;
    const atEnd = film.scrollLeft >= film.scrollWidth - film.clientWidth - 2;
    let idx = items.length - 1;
    if (!atEnd) {
      let best = Infinity;
      items.forEach((it, k) => {
        const d = Math.abs((it.offsetLeft - base) - film.scrollLeft);
        if (d < best) { best = d; idx = k; }
      });
    }
    counter.textContent = `${idx + 1} / ${items.length}`;
  };
  film.addEventListener('scroll', updateCounter, { passive: true });
  updateCounter();

  // ---------- タップで拡大（ライトボックス） ----------
  const lb = document.getElementById('lightbox');
  if (!lb) return;
  const lbImg = lb.querySelector('img');
  const lbCap = lb.querySelector('.lightbox-caption');
  let current = 0;

  const show = (i) => {
    current = (i + items.length) % items.length;
    const img = items[current].querySelector('img');
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = items[current].querySelector('figcaption')?.textContent || '';
  };
  const open = (i) => {
    show(i);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
  };
  const close = () => {
    lb.hidden = true;
    lbImg.src = '';
    document.body.style.overflow = '';
  };

  items.forEach((item, i) => {
    item.addEventListener('click', () => {
      if (moved > 6) { moved = 0; return; } // ドラッグ後のクリックは無視
      open(i);
    });
  });

  lb.addEventListener('click', (e) => {
    const nav = e.target.closest('.lightbox-nav');
    if (nav) { show(current + Number(nav.dataset.dir)); return; }
    close();
  });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
});
