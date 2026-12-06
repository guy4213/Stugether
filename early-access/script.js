// ספירה לאחור להשקה: 3.1.2027 בשעה 10:00, שעון ישראל (חורף)
const launch = new Date('2027-01-03T10:00:00+02:00').getTime();

function tick() {
  const left = Math.max(0, Math.floor((launch - Date.now()) / 1000));
  const parts = {
    days: Math.floor(left / 86400),
    hours: Math.floor(left / 3600) % 24,
    minutes: Math.floor(left / 60) % 60,
    seconds: left % 60,
  };
  for (const [unit, value] of Object.entries(parts)) {
    document.getElementById(`cd-${unit}`).textContent = String(value).padStart(2, '0');
  }
}
tick();
setInterval(tick, 1000);

// חלון הרשמה. בגרסה הזו הפרטים לא נשלחים לשום מקום.
const dialog = document.getElementById('signup');
const form = document.getElementById('signup-form');
const done = document.getElementById('signup-done');

document.querySelectorAll('[data-signup]').forEach((button) => {
  button.addEventListener('click', () => {
    form.reset();
    form.hidden = false;
    done.hidden = true;
    dialog.showModal();
  });
});

dialog.querySelector('.close').addEventListener('click', () => dialog.close());

form.addEventListener('submit', (event) => {
  event.preventDefault();
  form.hidden = true;
  done.hidden = false;
});

// נגן יוטיוב נטען רק כשלוחצים על התמונה
document.querySelectorAll('[data-youtube]').forEach((button) => {
  button.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    // כתוביות מוצגות כברירת מחדל (בעברית, ברגע שיועלו ב-YouTube Studio)
    frame.src = `https://www.youtube-nocookie.com/embed/${button.dataset.youtube}?autoplay=1&rel=0&playsinline=1&cc_load_policy=1&cc_lang_pref=he&hl=he`;
    frame.title = 'סרטון על StuGether';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    button.replaceWith(frame);
    frame.focus();
  });
});

// "להרשמה מוקדמת" בראש הדף מוביל לאזור "חודשיים במתנה", ומשם פותחים את הטופס
document.querySelectorAll('[data-goto]').forEach((button) => {
  button.addEventListener('click', () => {
    const target = document.getElementById(button.dataset.goto);
    target.scrollIntoView({ block: 'center' });
    // גם הפוקוס עובר לשם, כדי שמשתמשי מקלדת וקורא מסך ימשיכו מהמקום הנכון
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
});

// כפתור "עצירת אנימציה" (WCAG 2.2.2): עוצר את כל התנועה ב-hero, ונזכר בבחירה
(() => {
  const toggle = document.querySelector('.motion-toggle');
  if (!toggle) return;
  const KEY = 'stugether-motion-paused';
  function apply(paused) {
    document.documentElement.classList.toggle('motion-paused', paused);
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.textContent = paused ? 'הפעלת אנימציה' : 'עצירת אנימציה';
    document.dispatchEvent(new CustomEvent('motionchange'));
  }
  let saved = false;
  try { saved = localStorage.getItem(KEY) === '1'; } catch {}
  if (saved) apply(true);
  toggle.addEventListener('click', () => {
    const paused = !document.documentElement.classList.contains('motion-paused');
    try { localStorage.setItem(KEY, paused ? '1' : '0'); } catch {}
    apply(paused);
  });
})();
