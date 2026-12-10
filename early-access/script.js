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

// ---------------------------------------------------------------------------
// השרת של האתר הראשי: שם נשמרים הלידים והמעקב האנונימי (הדשבורד קורא משם).
// בבדיקה מקומית (localhost / 127.0.0.1) הכול הולך לאתר שרץ מקומית בפורט 3000.
// ---------------------------------------------------------------------------
const SITE = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? `http://${location.hostname}:3000`
  : 'https://www.stugether.net';

// מעקב אנונימי: בלי עוגיות ובלי פרטים אישיים. מזהה מבקר אקראי ב-localStorage,
// והמקור מהקישור (?src=qr בקוד ה-QR, או ?utm_source=).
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

// ---------------------------------------------------------------------------
// טפסי ההרשמה המוקדמת: הטופס בראש הדף והחלון שנפתח מהכפתור התחתון.
// שם מלא, אימייל, טלפון ואישור תנאי השימוש ומדיניות הפרטיות. ההרשמה לאתר עצמו
// סגורה כרגע, ולכן רק הפרטים האלה נשמרים (בדשבורד הלידים).
// ---------------------------------------------------------------------------
const THANKS = {
  title: 'תודה רבה!',
  lines: [
    'נרשמת להרשמה המוקדמת וקבלת חודשיים מתנה לשימוש בפלטפורמה :)',
    'בעלייה לאוויר ב - 3/1/2027 יום ראשון, בשעה 10:00 בבוקר, יישלח אלייך לינק עם קישור לאתר.',
  ],
  closing: 'למידה מוצלחת!',
};

const ERRORS = {
  invalid_name: 'נא להזין שם מלא.',
  invalid_email: 'כתובת האימייל לא נראית תקינה.',
  invalid_phone: 'מספר הטלפון לא נראה תקין, לדוגמה 050-1234567.',
  consent: 'כדי להירשם צריך לאשר את תנאי השימוש ואת מדיניות הפרטיות.',
  rate_limited: 'בוצעו יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.',
};
const GENERIC_ERROR = 'משהו השתבש ולא הצלחנו לשמור את הפרטים. נסו שוב בעוד רגע.';

// שולח את הטופס לשרת. מחזיר { ok } או { ok: false, message }.
async function sendLead(form) {
  const data = new FormData(form);
  const body = JSON.stringify({
    name: data.get('name'),
    email: data.get('email'),
    phone: data.get('phone'),
    consent: data.get('consent') === 'on',
    hp: data.get('hp') || '',
    form: form.dataset.form,
    visitor: visit.visitor,
    source: visit.source,
  });
  try {
    // text/plain: בקשה פשוטה בין שני דומיינים, בלי preflight
    const res = await fetch(`${SITE}/api/early-access/lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body,
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json && json.ok === true) return { ok: true };
    return { ok: false, message: ERRORS[json && json.error] || GENERIC_ERROR };
  } catch {
    return { ok: false, message: GENERIC_ERROR };
  }
}

// מחברים טופס: ספירת "התחיל למלא", שליחה, שגיאה והודעת תודה
function wireLeadForm(form, onSuccess) {
  const error = form.querySelector('.form-error');
  const submit = form.querySelector('[type="submit"]');
  const label = submit.textContent;

  form.addEventListener('focusin', () => track('lead_start', form.dataset.form), { once: true });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    error.hidden = true;
    submit.disabled = true;
    submit.textContent = 'שולחים...';
    const result = await sendLead(form);
    submit.disabled = false;
    submit.textContent = label;
    if (result.ok) return onSuccess();
    error.textContent = result.message;
    error.hidden = false;
  });
}

// הטופס בראש הדף: אחרי השליחה מוחלף בהודעת התודה
const lead = document.getElementById('lead-form');
wireLeadForm(lead, () => {
  const box = document.getElementById('lead-done');
  const title = document.createElement('b');
  title.textContent = THANKS.title;
  box.replaceChildren(title);
  for (const text of [...THANKS.lines, THANKS.closing]) {
    const line = document.createElement('span');
    line.textContent = text;
    box.append(line);
  }
  lead.hidden = true;
});

// חלון ההרשמה מהכפתור התחתון (ומהכפתור בתפריט)
const dialog = document.getElementById('signup');
const form = document.getElementById('signup-form');
const done = document.getElementById('signup-done');

function openSignup() {
  if (dialog.open) return;
  form.reset();
  form.querySelector('.form-error').hidden = true;
  form.hidden = false;
  done.hidden = true;
  dialog.showModal();
}

document.querySelectorAll('[data-signup]').forEach((button) => {
  button.addEventListener('click', openSignup);
});

dialog.querySelector('.close').addEventListener('click', () => dialog.close());

wireLeadForm(form, () => {
  form.hidden = true;
  done.hidden = false;
  // הפוקוס עובר להודעה, כדי שקורא מסך יקריא אותה
  done.querySelector('h2').focus();
});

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

// "להרשמה מוקדמת" בתפריט גולל לאזור "חודשיים במתנה" ופותח את טופס ההרשמה אוטומטית
document.querySelectorAll('[data-goto]').forEach((button) => {
  button.addEventListener('click', () => {
    const target = document.getElementById(button.dataset.goto);
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
    if (!smooth) return openSignup();
    // פותחים בסיום הגלילה (עם גיבוי למקרה שהדפדפן לא תומך באירוע)
    let opened = false;
    const open = () => { if (!opened) { opened = true; openSignup(); } };
    window.addEventListener('scrollend', open, { once: true });
    setTimeout(open, 1200);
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

// לחיצות על כפתורי ההרשמה (בתפריט ובאזור "חודשיים במתנה")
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
