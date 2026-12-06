// אפקטים חזותיים בלבד. הספירה לאחור והטופס נמצאים ב-script.js
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = document.querySelector('.hero');
  const scene = document.querySelector('.scene');

  // התלת־ממד נטען אחרי הדף. אם אין WebGL או שהטעינה נכשלה, נשארת גרסת ה-CSS
  function load3d() {
    const probe = document.createElement('canvas');
    if (navigator.connection?.saveData || !probe.getContext('webgl2')) return;
    import('./hero3d.js').then((m) => m.mount(hero, scene, { calm })).catch(() => {});
  }
  const whenIdle = () => (window.requestIdleCallback || setTimeout)(load3d, { timeout: 600 });
  if (document.readyState === 'complete') whenIdle();
  else addEventListener('load', whenIdle);

  if (calm) return;

  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const wide = matchMedia('(min-width: 801px)');

  // כניסה הדרגתית של אלמנטים בגלילה
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.add('in');
        io.unobserve(target);
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.title, .lead, .countdown h2, .timer > div, .steps li, .also, .split figure, .list li, .hub-tablet, .hub-bubble, .faq details, .cta > :not(.aura)')
      .forEach((el) => {
        const index = [...el.parentElement.children].indexOf(el);
        el.style.setProperty('--wait', `${Math.min(index, 3) * 0.08}s`);
        el.classList.add('reveal');
        io.observe(el);
      });
  }

  // פרלקסה בגלילה
  const auras = [...document.querySelectorAll('.aura')];
  let queued = false;
  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!wide.matches) return;
      scene.style.setProperty('--sy', Math.min(scrollY, 900));
      auras.forEach((aura) => {
        const box = aura.parentElement.getBoundingClientRect();
        const offset = (box.top + box.height / 2 - innerHeight / 2) * -0.14;
        aura.style.setProperty('--shift', `${offset.toFixed(1)}px`);
      });
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // תגובה לעכבר
  if (finePointer) {
    hero.addEventListener('pointermove', (event) => {
      const box = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
      hero.style.setProperty('--my', ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
    });
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--mx', 0);
      hero.style.setProperty('--my', 0);
    });

    document.querySelectorAll('.timer > div, .steps li, .split figure').forEach((card) => {
      card.classList.add('tilt');
      card.addEventListener('pointermove', (event) => {
        const box = card.getBoundingClientRect();
        card.style.setProperty('--ry', `${(((event.clientX - box.left) / box.width - 0.5) * 8).toFixed(2)}deg`);
        card.style.setProperty('--rx', `${(((event.clientY - box.top) / box.height - 0.5) * -8).toFixed(2)}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      });
    });
  }

  // חלקיקים ב-hero, פועלים רק כשהוא על המסך
  const canvas = document.querySelector('.particles');
  const ctx = canvas.getContext('2d');
  let dots = [], frame = 0, visible = true, width = 0, height = 0;

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = hero.clientWidth;
    height = hero.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    dots = Array.from({ length: wide.matches ? 55 : 20 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.8 + 0.4,
      v: Math.random() * 0.22 + 0.05,
      a: Math.random() * 0.45 + 0.15,
    }));
  }
  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (const dot of dots) {
      dot.y -= dot.v;
      if (dot.y < -3) dot.y = height + 3;
      ctx.fillStyle = `rgba(150, 235, 230, ${dot.a})`;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = requestAnimationFrame(draw);
  }
  function run() {
    cancelAnimationFrame(frame);
    const paused = document.documentElement.classList.contains('motion-paused');
    const active = visible && !document.hidden && !paused;
    hero.classList.toggle('paused', !active);
    if (active && ctx) draw();
  }
  if (ctx) {
    resize();
    addEventListener('resize', resize);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(hero);
  }
  document.addEventListener('visibilitychange', run);
  document.addEventListener('motionchange', run);
  run();
})();
