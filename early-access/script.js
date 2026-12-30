// ---------------------------------------------------------------------------
// השרת של האתר הראשי: שם ההרשמה והמעקב האנונימי (הדשבורד קורא משם).
// בבדיקה מקומית (localhost / 127.0.0.1) הכול הולך לאתר שרץ מקומית בפורט 3000.
// ---------------------------------------------------------------------------
const SITE = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? `http://${location.hostname}:3000`
  : 'https://www.stugether.net';

// מעקב אנונימי: בלי עוגיות, בלי פרטים אישיים ובלי שמירה במכשיר. מזהה אקראי לטעינת הדף,
// והמקור מהקישור (?src=qr בקוד ה-QR, או ?utm_source=).
const visit = (() => {
  const params = new URLSearchParams(location.search);
  const clean = (value) => (value && /^[A-Za-z0-9._-]{1,64}$/.test(value) ? value : null);
  // המזהה שגרסאות קודמות שמרו
  try { localStorage.removeItem('stugether-vid'); } catch {}
  const visitor = crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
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

// קישורי ההרשמה מובילים להרשמה באתר (/signup?early=1), עם המקור והמזהה של הביקור,
// כדי שהדשבורד ישייך את ההרשמה לכניסה לדף
document.querySelectorAll('[data-signup]').forEach((link) => {
  const url = new URL('/signup', SITE);
  url.searchParams.set('early', '1');
  if (visit.source) url.searchParams.set('src', visit.source);
  if (visit.visitor) url.searchParams.set('vid', visit.visitor);
  // מקור המודעה (utm_* ו-fbclid של מטא) עובר להרשמה, כדי שיישמר על המשתמש החדש
  const params = new URLSearchParams(location.search);
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].forEach((key) => {
    const value = params.get(key);
    if (value) url.searchParams.set(key, value.slice(0, 500));
  });
  link.href = url.href;
});

// Meta Pixel: ViewContent פעם אחת, כשלפחות חצי מאזור ההרשמה (#join) על המסך
(() => {
  const join = document.getElementById('join');
  if (!join || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'ViewContent', { content_name: 'signup_section' });
    }
  }, { threshold: 0.5 });
  observer.observe(join);
})();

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

// "להרשמה מוקדמת" בתפריט ו"לפרטים נוספים" גוללים לאזור המתאים
document.querySelectorAll('[data-goto]').forEach((button) => {
  button.addEventListener('click', () => {
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(button.dataset.goto).scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
  });
});

// כפתור "עצירת אנימציה" (WCAG 2.2.2): עוצר את התנועה ב-hero ובשעון החול, ונזכר בבחירה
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

// לחיצות על כפתורי ההרשמה: nav (תפריט), hero (למעלה), soon (שעון החול), final (למטה)
document.querySelectorAll('[data-track]').forEach((el) => {
  el.addEventListener('click', () => track('landing_cta', el.dataset.track));
});

// אילו שאלות נפתחו. המספר (data-faq) קבוע לכל שאלה, כי הדשבורד מזהה לפיו
document.querySelectorAll('.faq details').forEach((details) => {
  details.addEventListener('toggle', () => {
    if (details.open) track('landing_faq', details.dataset.faq);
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
