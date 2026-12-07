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

// נגן יוטיוב נטען רק כשלוחצים על התמונה
document.querySelectorAll('[data-youtube]').forEach((button) => {
  button.addEventListener('click', () => {
    track('landing_video');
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

// "להרשמה מוקדמת" בראש הדף מוביל לאזור "חודשיים במתנה", ומשם עוברים להרשמה באתר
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

// מעקב אנונימי לדשבורד ההרשמה המוקדמת (נשמר ב-www.stugether.net): כניסות, גלילה,
// לחיצות, סרטון ושאלות. בלי עוגיות ובלי פרטים אישיים: מזהה מבקר אקראי ב-localStorage,
// והמקור מהקישור (?src=qr בקוד ה-QR, או ?utm_source=). המקור והמזהה עוברים לקישור
// ההרשמה, כדי שהרשמה תשויך לביקור שהוביל אליה.
// בבדיקה מקומית (localhost / 127.0.0.1) הכול הולך לאתר שרץ מקומית בפורט 3000.
const SITE = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? `http://${location.hostname}:3000`
  : 'https://www.stugether.net';

const visit = (() => {
  const params = new URLSearchParams(location.search);
  const clean = (value) => (value && /^[A-Za-z0-9._-]{1,64}$/.test(value) ? value : null);
  let visitor = null;
  try {
    visitor = localStorage.getItem('stugether-vid');
    if (!visitor) {
      visitor = crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
      localStorage.setItem('stugether-vid', visitor);
    }
  } catch {}
  let referrer = null;
  try {
    const host = document.referrer && new URL(document.referrer).hostname;
    if (host && host !== location.hostname) referrer = host;
  } catch {}
  return { source: clean(params.get('src') || params.get('utm_source')), visitor, referrer };
})();

function track(event, detail) {
  const body = JSON.stringify({
    event,
    detail: detail ?? null,
    visitor: visit.visitor,
    source: visit.source,
    referrer: visit.referrer,
  });
  const url = `${SITE}/api/early-access/track`;
  try {
    if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))) return;
  } catch {}
  fetch(url, { method: 'POST', body, keepalive: true, mode: 'no-cors' }).catch(() => {});
}

track('landing_view');

// הכפתור התחתון: להרשמה באתר, עם המקור והמזהה
const signupLink = document.querySelector('[data-track="final"]');
if (signupLink) {
  const url = new URL('/signup', SITE);
  url.searchParams.set('early', '1');
  if (visit.source) url.searchParams.set('src', visit.source);
  if (visit.visitor) url.searchParams.set('vid', visit.visitor);
  signupLink.href = url.href;
}

// לחיצות על כפתורי ההרשמה (בר עליון, hero ולמטה)
document.querySelectorAll('[data-track]').forEach((el) => {
  el.addEventListener('click', () => track('landing_cta', el.dataset.track));
});

// אילו שאלות נפתחו
document.querySelectorAll('.faq details').forEach((details, i) => {
  details.addEventListener('toggle', () => {
    if (details.open) track('landing_faq', String(i + 1));
  });
});

// עומק גלילה: 25/50/75/100 אחוז מהדף, כל אחד פעם אחת
(() => {
  const sent = new Set();
  let pending = false;
  function check() {
    pending = false;
    const seen = ((window.scrollY + window.innerHeight) / document.documentElement.scrollHeight) * 100;
    for (const mark of [25, 50, 75, 100]) {
      if (!sent.has(mark) && seen >= (mark === 100 ? 97 : mark)) {
        sent.add(mark);
        track('landing_scroll', String(mark));
      }
    }
  }
  window.addEventListener('scroll', () => {
    if (!pending) {
      pending = true;
      requestAnimationFrame(check);
    }
  }, { passive: true });
})();
