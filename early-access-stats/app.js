// StuGether — early-access leads dashboard (leads + the landing page funnel).
// Data: GET www.stugether.net/api/early-access/stats?days=… with the password
// as a Bearer token (see app/api/early-access/stats/route.ts). Everything is
// drawn here with plain DOM/SVG; text from the data goes in with textContent.
'use strict';

// Locally (localhost / 127.0.0.1): the app on port 3000 of the same host.
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const API = LOCAL ? `http://${location.hostname}:3000` : 'https://www.stugether.net';
const LANDING = 'https://landing-page.stugether.net/';
const PASSWORD_KEY = 'stugether-stats-password';
const RANGE_KEY = 'stugether-stats-range';
const REFRESH_MS = 60_000;

const RANGES = [
  { value: '1', label: 'היום' },
  { value: '7', label: '7 ימים' },
  { value: '30', label: '30 ימים' },
  { value: 'all', label: 'מההתחלה' },
];

// Hebrew names for the codes the API returns.
const LABELS = {
  device: { mobile: 'נייד', desktop: 'מחשב', tablet: 'טאבלט', '': 'לא ידוע' },
  cta: { nav: 'הכפתור בתפריט העליון', hero: 'הכפתור "קח אותי להרשמה מוקדמת" למעלה', soon: 'הקישור ליד שעון החול', final: 'הכפתור "אני רוצה להירשם" למטה' },
  form: { hero: 'הטופס בראש הדף', dialog: 'החלון מהכפתור התחתון', '': 'לא ידוע' },
  leadOk: { new: 'ליד חדש', existing: 'האימייל כבר היה ברשימה' },
  leadError: {
    invalid_name: 'שם לא תקין',
    invalid_email: 'אימייל לא תקין',
    invalid_phone: 'טלפון לא תקין',
    consent: 'לא אישרו את התנאים',
    invalid: 'בקשה לא תקינה',
    rate_limited: 'יותר מדי ניסיונות',
    not_ready: 'תקלה: מסד הנתונים לא מוכן',
    failed: 'תקלת שרת',
  },
  faq: {
    1: 'צריך להגיע עם מישהו?',
    2: 'אפשר ללמוד לבד?',
    3: 'מה עושה עוזר ה-AI?',
    4: 'מתי משיקים? (הוסרה מהדף)',
    5: 'מה כוללים החודשיים במתנה?',
    6: 'מה קורה לאחר ההטבה?',
  },
  signupOk: {
    session: 'נרשמו ונכנסו מיד',
    confirm_email: 'נרשמו, צריכים לאשר במייל',
    existing_account: 'המייל כבר היה רשום',
  },
  googleOk: {
    new: 'חשבון חדש',
    existing: 'חשבון שכבר היה קיים',
    already: 'כבר נרשמו קודם',
    unrecorded: 'לא נשמר (תקלה)',
  },
  error: {
    terms: 'לא אישרו את תנאי השימוש',
    weak_password: 'סיסמה חלשה מדי',
    email_address_invalid: 'כתובת מייל לא תקינה',
    validation_failed: 'כתובת מייל לא תקינה',
    over_email_send_rate_limit: 'יותר מדי ניסיונות (מייל)',
    over_request_rate_limit: 'יותר מדי ניסיונות',
    signup_disabled: 'ההרשמה כבויה בשרת',
    email_provider_disabled: 'ההרשמה במייל כבויה בשרת',
    closed: 'ההרשמה סגורה כרגע',
    unknown: 'שגיאה לא ידועה',
  },
  googleError: {
    access_denied: 'ביטלו את הכניסה עם Google',
    no_code: 'הכניסה עם Google לא הושלמה',
    exchange_failed: 'הכניסה עם Google נכשלה',
    closed: 'ההרשמה סגורה כרגע (החשבון נמחק)',
  },
};

const state = { password: null, range: 'all', data: null, timer: null, inflight: null };

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
const numberFormat = new Intl.NumberFormat('he-IL');
const percentFormat = new Intl.NumberFormat('he-IL', { style: 'percent', maximumFractionDigits: 1 });
const dayFormat = new Intl.DateTimeFormat('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' });
const stampFormat = new Intl.DateTimeFormat('he-IL', {
  timeZone: 'Asia/Jerusalem',
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const fmt = (n) => numberFormat.format(n ?? 0);
const share = (part, whole) => (whole > 0 ? percentFormat.format(part / whole) : '—');
const parseDay = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const shortDay = (day) => {
  const date = parseDay(day);
  return `${date.getDate()}.${date.getMonth() + 1}`;
};
const longDay = (day) => dayFormat.format(parseDay(day));
const stamp = (iso) => (iso ? stampFormat.format(new Date(iso)) : '');
const sourceLabel = (source) => (source ? (source === 'qr' ? 'QR' : source) : 'ישיר / בלי מקור');

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  setProps(node, props);
  append(node, children);
  return node;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svg(tag, props = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  setProps(node, props);
  append(node, children);
  return node;
}

function setProps(node, props) {
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.setAttribute('class', value);
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
}

function append(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

function card(title, sub, ...children) {
  return el('section', { class: 'card' }, el('h2', { text: title }), sub ? el('p', { class: 'sub', text: sub }) : null, children);
}

function empty(text = 'עוד אין נתונים בתקופה הזו.') {
  return el('p', { class: 'empty', text });
}

function table(headers, rows, { tall = false } = {}) {
  return el(
    'div',
    { class: tall ? 'table-wrap tall' : 'table-wrap', tabindex: tall ? 0 : null },
    el(
      'table',
      {},
      el('thead', {}, el('tr', {}, headers.map((h) => el('th', { class: h.num ? 'num' : null, scope: 'col', text: h.label })))),
      el(
        'tbody',
        {},
        rows.map((row) =>
          el(
            'tr',
            {},
            row.map((cell, i) =>
              cell instanceof Node
                ? el('td', { class: headers[i].num ? 'num' : headers[i].ltr ? 'ltr' : null }, cell)
                : el('td', { class: headers[i].num ? 'num' : headers[i].ltr ? 'ltr' : null, text: cell ?? '' }),
            ),
          ),
        ),
      ),
    ),
  );
}

function tableView(headers, rows) {
  return el('details', { class: 'table-view' }, el('summary', { text: 'הצגה כטבלה' }), table(headers, rows));
}

// ---------------------------------------------------------------------------
// Tooltip (hover and keyboard focus)
// ---------------------------------------------------------------------------
const tooltip = document.getElementById('tooltip');

function showTooltip(target, title, rows, event) {
  tooltip.replaceChildren(
    el('div', { class: 'tt-title', text: title }),
    rows.map(([name, value]) => el('div', { class: 'tt-row' }, el('b', { text: value }), el('span', { text: name }))),
  );
  tooltip.hidden = false;
  const box = tooltip.getBoundingClientRect();
  let x;
  let y;
  if (event && 'clientX' in event) {
    x = event.clientX + 14;
    y = event.clientY + 14;
  } else {
    const rect = target.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top - box.height - 8;
  }
  x = Math.min(Math.max(8, x), window.innerWidth - box.width - 8);
  y = Math.min(Math.max(8, y), window.innerHeight - box.height - 8);
  tooltip.style.left = `${x}px`;
  tooltip.style.top = `${y}px`;
}

function hideTooltip() {
  tooltip.hidden = true;
}

function withTooltip(node, title, rows) {
  const show = (event) => showTooltip(node, title, rows, event);
  node.addEventListener('pointermove', show);
  node.addEventListener('focus', show);
  node.addEventListener('pointerleave', hideTooltip);
  node.addEventListener('blur', hideTooltip);
  return node;
}

// ---------------------------------------------------------------------------
// Charts
// ---------------------------------------------------------------------------

// Clean y-axis steps for whole counts.
function niceStep(max, count = 4) {
  const raw = max / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  return Math.max(1, (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow);
}

// Column chart, one series: points = [{ label, title, value, rows }].
// The tallest column is labelled; every column has a hover/focus tooltip, and
// the table view below the chart carries every value.
function columnChart(points, { height = 190, name }) {
  const wrap = el('div', { class: 'chart' });
  let lastWidth = 0;

  function draw() {
    const width = Math.round(wrap.clientWidth);
    if (!width || width === lastWidth) return;
    lastWidth = width;
    const m = { top: 22, right: 8, bottom: 26, left: 40 };
    const w = width - m.left - m.right;
    const h = height - m.top - m.bottom;
    const max = Math.max(0, ...points.map((p) => p.value));
    const step = niceStep(Math.max(max, 1));
    const top = Math.max(step, Math.ceil(max / step) * step);
    const y = (v) => m.top + h - (v / top) * h;
    const band = w / points.length;
    const barWidth = Math.max(1, Math.min(24, band - 2, band * 0.72));
    const peak = points.reduce((best, p, i) => (p.value > (points[best]?.value ?? -1) ? i : best), 0);
    const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(w / 56))));

    const root = svg('svg', { viewBox: `0 0 ${width} ${height}`, height, role: 'img', 'aria-label': name });
    for (let v = 0; v <= top; v += step) {
      root.append(
        svg('line', { class: v === 0 ? 'baseline' : 'grid-line', x1: m.left, x2: width - m.right, y1: y(v), y2: y(v) }),
        svg('text', { class: 'tick', x: m.left - 8, y: y(v) + 4, 'text-anchor': 'end', text: fmt(v) }),
      );
    }

    points.forEach((p, i) => {
      const cx = m.left + band * i + band / 2;
      const x = cx - barWidth / 2;
      const barHeight = (p.value / top) * h;
      const hit = svg('rect', {
        class: 'hit',
        x: m.left + band * i,
        y: m.top,
        width: band,
        height: h,
        tabindex: 0,
        role: 'img',
        'aria-label': `${p.title}: ${fmt(p.value)}`,
      });
      withTooltip(hit, p.title, p.rows);
      root.append(hit);
      if (barHeight > 0) {
        const r = Math.min(4, barWidth / 2, barHeight);
        const yTop = y(p.value);
        const base = m.top + h;
        root.append(
          svg('path', {
            class: 'col',
            d: `M${x},${base}V${yTop + r}A${r},${r} 0 0 1 ${x + r},${yTop}H${x + barWidth - r}A${r},${r} 0 0 1 ${x + barWidth},${yTop + r}V${base}Z`,
          }),
        );
      }
      // Every n-th label, and the last one when it isn't crowded by the one before.
      const last = points.length - 1;
      if (i % labelEvery === 0 || (i === last && last % labelEvery >= labelEvery / 2)) {
        root.append(svg('text', { class: 'tick', x: cx, y: height - 6, 'text-anchor': 'middle', text: p.label }));
      }
    });

    if (max > 0) {
      const cx = m.left + band * peak + band / 2;
      root.append(
        svg('text', {
          class: 'peak',
          x: Math.min(Math.max(cx, m.left + 12), width - m.right - 12),
          y: y(points[peak].value) - 6,
          'text-anchor': 'middle',
          text: fmt(points[peak].value),
        }),
      );
    }
    wrap.replaceChildren(root);
  }

  new ResizeObserver(draw).observe(wrap);
  return wrap;
}

// Horizontal bars (RTL: the baseline is on the right).
// rows = [{ label, note?, value, tooltip? }]. meter: a track behind each bar,
// for shares of a whole (max = the whole).
function barList(rows, { max, meter = false } = {}) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return el(
    'ul',
    { class: meter ? 'bars meter' : 'bars' },
    rows.map((row) => {
      const width = top > 0 ? Math.min(100, (row.value / top) * 100) : 0;
      const item = el(
        'li',
        { class: 'bar-row', tabindex: row.tooltip ? 0 : null },
        el('span', { class: 'bar-label' }, row.label, row.note ? el('span', { class: 'bar-note', text: row.note }) : null),
        el('span', { class: 'bar-track' }, el('span', { class: 'bar-fill', style: `inline-size:${width}%` })),
        el('span', { class: 'bar-value', text: row.display ?? fmt(row.value) }),
      );
      if (row.tooltip) withTooltip(item, row.label, row.tooltip);
      return item;
    }),
  );
}

// ---------------------------------------------------------------------------
// Data helpers
// ---------------------------------------------------------------------------
function eventsOf(data, name) {
  return data.events.filter((e) => e.event === name);
}

function sumOf(rows, key = 'total') {
  return rows.reduce((s, r) => s + Number(r[key] ?? 0), 0);
}

function visitorsFor(data, name, detail) {
  return data.events.find((e) => e.event === name && e.detail === detail)?.visitors ?? 0;
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------
function leadsOf(data) {
  return data.leads ?? { total: 0, in_range: 0, daily: [], sources: [], forms: [], leads: [] };
}

function headline(data) {
  const f = data.funnel;
  const l = leadsOf(data);
  const started = sumOf(eventsOf(data, 'lead_start'), 'visitors');
  const failed = sumOf(eventsOf(data, 'lead_error'));
  const repeat = data.events.find((e) => e.event === 'lead_ok' && e.detail === 'existing')?.total ?? 0;
  const tile = (label, value, note) =>
    el('div', { class: 'card tile' }, el('p', { class: 'label', text: label }), el('p', { class: 'value', text: value }), note ? el('p', { class: 'note', text: note }) : null);
  return el(
    'div',
    { class: 'headline' },
    el(
      'section',
      { class: 'card hero', 'aria-label': 'לידים' },
      el('p', { class: 'label', text: 'השאירו פרטים' }),
      el('p', { class: 'value', text: fmt(l.in_range) }),
      el('p', {
        class: 'note',
        text: `${share(l.in_range, f.visitors)} מהמבקרים${l.total !== l.in_range ? ` · ${fmt(l.total)} בסך הכול מההתחלה` : ''}`,
      }),
    ),
    el(
      'div',
      { class: 'tiles' },
      tile('כניסות לדף', fmt(f.views), 'כולל כניסות חוזרות'),
      tile('מבקרים ייחודיים', fmt(f.visitors), 'דפדפנים שונים'),
      tile('לחצו על כפתור ההרשמה', fmt(f.cta), `${share(f.cta, f.visitors)} מהמבקרים`),
      tile('התחילו למלא טופס', fmt(started), `${share(started, f.visitors)} מהמבקרים`),
      tile('נכשלו בשליחה', fmt(failed), 'קיבלו הודעת שגיאה בטופס'),
      tile('כבר היו ברשימה', fmt(repeat), 'שלחו שוב עם אותו אימייל'),
    ),
  );
}

function funnelCard(data) {
  const f = data.funnel;
  const l = leadsOf(data);
  const steps = [
    ['נכנסו לדף הנחיתה', f.visitors],
    ['גללו לפחות חצי דף', f.scrolled_half],
    ['הגיעו לסוף הדף', f.reached_end],
    ['לחצו על כפתור ההרשמה למטה', f.cta],
    ['הגיעו לדף ההרשמה באתר', f.signup_page],
    ['נרשמו לאתר', f.signups],
    ['התחילו למלא טופס (גרסה ישנה)', sumOf(eventsOf(data, 'lead_start'), 'visitors')],
    ['השאירו פרטים (גרסה ישנה)', l.in_range],
  ];
  const base = f.visitors;
  return card(
    'המסלול: מהכניסה ועד ההרשמה',
    'כל שלב סופר מבקרים ייחודיים; האחוז הוא מתוך מי שנכנס לדף. אפשר להירשם גם מהכפתור למעלה, בלי ללחוץ על הכפתור למטה.',
    barList(
      steps.map(([label, value], i) => ({
        label,
        value,
        note: i === 0 ? null : `${share(value, base)} מהמבקרים`,
      })),
      { max: Math.max(1, ...steps.map((s) => s[1])) },
    ),
  );
}

function dailyCards(data) {
  const leadsByDay = new Map(leadsOf(data).daily.map((d) => [d.day, d.leads]));
  const daily = data.daily.map((d) => ({ ...d, leads: leadsByDay.get(d.day) ?? 0 }));
  const pointsFor = (key) =>
    daily.map((d) => ({
      label: shortDay(d.day),
      title: longDay(d.day),
      value: d[key],
      rows: [
        ['מבקרים', fmt(d.visitors)],
        ['כניסות', fmt(d.views)],
        ['לחצו על כפתור ההרשמה', fmt(d.cta)],
        ['השאירו פרטים', fmt(d.leads)],
      ],
    }));
  const tableRows = daily
    .slice()
    .reverse()
    .map((d) => [longDay(d.day), fmt(d.visitors), fmt(d.views), fmt(d.cta), fmt(d.leads)]);
  const headers = [
    { label: 'יום' },
    { label: 'מבקרים', num: true },
    { label: 'כניסות', num: true },
    { label: 'לחצו על כפתור ההרשמה', num: true },
    { label: 'לידים', num: true },
  ];
  return el(
    'div',
    { class: 'grid' },
    card('מבקרים ביום', 'מבקרים ייחודיים בדף הנחיתה, לפי שעון ישראל', columnChart(pointsFor('visitors'), { name: 'מבקרים ביום' }), tableView(headers, tableRows)),
    card('לידים ביום', 'מי שהשאיר פרטים, לפי שעון ישראל', columnChart(pointsFor('leads'), { name: 'לידים ביום' }), tableView(headers, tableRows)),
  );
}

function sourcesCard(data) {
  const leadBySource = new Map(leadsOf(data).sources.map((s) => [s.source, s.leads]));
  const seen = new Set();
  const rows = data.sources.map((r) => {
    seen.add(r.source);
    return { source: r.source, visitors: r.visitors, cta: r.cta, leads: leadBySource.get(r.source) ?? 0 };
  });
  for (const [source, leads] of leadBySource) {
    if (!seen.has(source)) rows.push({ source, visitors: 0, cta: 0, leads });
  }
  rows.sort((a, b) => b.visitors - a.visitors || b.leads - a.leads);
  return card(
    'מאיפה הגיעו',
    'לפי ?src= בקישור (למשל QR). "ישיר" = בלי מקור בקישור.',
    rows.length
      ? table(
          [
            { label: 'מקור' },
            { label: 'מבקרים', num: true },
            { label: 'לחצו על כפתור ההרשמה', num: true },
            { label: 'לידים', num: true },
            { label: 'המרה', num: true },
          ],
          rows.map((r) => [sourceLabel(r.source), fmt(r.visitors), fmt(r.cta), fmt(r.leads), share(r.leads, r.visitors)]),
        )
      : empty(),
  );
}

function devicesCard(data) {
  const order = ['mobile', 'desktop', 'tablet', ''];
  const colors = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--axis)'];
  const rows = order
    .map((device, i) => ({ device, color: colors[i], ...(data.devices.find((d) => d.device === device) ?? { visitors: 0, views: 0 }) }))
    .filter((r) => r.visitors > 0);
  const total = sumOf(rows, 'visitors');
  if (!total) return card('מכשירים', 'מבקרים ייחודיים לפי סוג מכשיר', empty());
  const bar = el(
    'div',
    { class: 'segbar', role: 'img', 'aria-label': rows.map((r) => `${LABELS.device[r.device]}: ${share(r.visitors, total)}`).join(', ') },
    rows.map((r) => {
      const part = r.visitors / total;
      const seg = el('div', {
        class: 'seg',
        tabindex: 0,
        style: `flex:${r.visitors} 1 0;background:${r.color}`,
        text: part >= 0.12 ? share(r.visitors, total) : '',
      });
      return withTooltip(seg, LABELS.device[r.device], [
        ['מבקרים', fmt(r.visitors)],
        ['חלק', share(r.visitors, total)],
        ['כניסות', fmt(r.views)],
      ]);
    }),
  );
  return card(
    'מכשירים',
    'מבקרים ייחודיים לפי סוג מכשיר',
    bar,
    el(
      'ul',
      { class: 'legend' },
      rows.map((r) => el('li', {}, el('span', { class: 'swatch', style: `background:${r.color}` }), LABELS.device[r.device])),
    ),
    tableView(
      [{ label: 'מכשיר' }, { label: 'מבקרים', num: true }, { label: 'חלק', num: true }, { label: 'כניסות', num: true }],
      rows.map((r) => [LABELS.device[r.device], fmt(r.visitors), share(r.visitors, total), fmt(r.views)]),
    ),
  );
}

function engagementCard(data) {
  const visitors = data.funnel.visitors;
  const scroll = ['25', '50', '75', '100'].map((mark) => ({
    label: mark === '100' ? 'עד הסוף' : `${mark}% מהדף`,
    value: visitorsFor(data, 'landing_scroll', mark),
  }));
  const cta = ['nav', 'hero', 'soon', 'final'].map((detail) => {
    const row = data.events.find((e) => e.event === 'landing_cta' && e.detail === detail);
    return {
      label: LABELS.cta[detail],
      value: row?.visitors ?? 0,
      tooltip: [
        ['מבקרים שלחצו', fmt(row?.visitors ?? 0)],
        ['לחיצות', fmt(row?.total ?? 0)],
      ],
    };
  });
  const video = eventsOf(data, 'landing_video');
  const faq = Object.keys(LABELS.faq).map((n) => {
    const row = data.events.find((e) => e.event === 'landing_faq' && e.detail === n);
    return { label: LABELS.faq[n], value: row?.total ?? 0 };
  });
  if (!visitors) return card('מה עשו בדף', null, empty());
  return card(
    'מה עשו בדף',
    'מבקרים ייחודיים, מתוך מי שנכנס לדף',
    el('h3', { text: 'כמה גללו' }),
    barList(
      scroll.map((s) => ({ ...s, display: share(s.value, visitors), tooltip: [['מבקרים', fmt(s.value)]] })),
      { max: visitors, meter: true },
    ),
    el('h3', { text: 'לחיצות על כפתורי ההרשמה' }),
    barList(cta),
    el('h3', { text: 'הסרטון' }),
    barList([
      {
        label: 'הפעילו את הסרטון',
        value: sumOf(video, 'visitors'),
        display: share(sumOf(video, 'visitors'), visitors),
        tooltip: [
          ['מבקרים', fmt(sumOf(video, 'visitors'))],
          ['הפעלות', fmt(sumOf(video))],
        ],
      },
    ], { max: visitors, meter: true }),
    el('h3', { text: 'שאלות שנפתחו (פעמים)' }),
    barList(faq),
  );
}

function formResultsCard(data) {
  const l = leadsOf(data);
  const errors = eventsOf(data, 'lead_error')
    .map((e) => ({ label: LABELS.leadError[e.detail] ?? e.detail ?? 'שגיאה', value: e.total }))
    .sort((a, b) => b.value - a.value);
  const ok = eventsOf(data, 'lead_ok').map((e) => ({ label: LABELS.leadOk[e.detail] ?? e.detail, value: e.total }));
  const started = ['hero', 'dialog'].map((form) => ({ label: LABELS.form[form], value: visitorsFor(data, 'lead_start', form) }));
  const byForm = l.forms.map((r) => ({ label: LABELS.form[r.form] ?? 'לא ידוע', value: r.leads }));
  return card(
    'הצלחות וכישלונות בטופס',
    'ניסיונות שליחה (לא מבקרים ייחודיים)',
    el('h3', { text: 'למה נכשלו' }),
    errors.length ? barList(errors) : empty('לא היו שגיאות בתקופה הזו.'),
    el('h3', { text: 'שליחות' }),
    ok.length ? barList(ok) : empty('עוד לא נשלחו טפסים.'),
    el('h3', { text: 'התחילו למלא (מבקרים)' }),
    barList(started),
    el('h3', { text: 'באיזה טופס השאירו פרטים' }),
    byForm.length ? barList(byForm) : empty(),
  );
}

// Accounts created on the site itself (signup + Google). Signups are closed
// for now, so this shows only if there is anything to show.
function accountsCard(data) {
  const errors = [
    ...eventsOf(data, 'signup_error').map((e) => ({ label: LABELS.error[e.detail] ?? e.detail ?? 'שגיאה', value: e.total, kind: 'מייל' })),
    ...eventsOf(data, 'google_error').map((e) => ({ label: LABELS.googleError[e.detail] ?? `Google: ${e.detail ?? 'שגיאה'}`, value: e.total, kind: 'Google' })),
  ].sort((a, b) => b.value - a.value);
  const ok = eventsOf(data, 'signup_ok').map((e) => ({ label: LABELS.signupOk[e.detail] ?? e.detail, value: e.total }));
  const googleClicks = sumOf(eventsOf(data, 'google_click'));
  const google = eventsOf(data, 'google_ok').map((e) => ({ label: LABELS.googleOk[e.detail] ?? e.detail, value: e.total }));
  const googleErrors = sumOf(eventsOf(data, 'google_error'));
  if (!errors.length && !ok.length && !googleClicks && !google.length && !data.signups.length) return null;
  return card(
    'הרשמות לאתר עצמו',
    'חשבונות שנפתחו בטופס ההרשמה של האתר (כשההרשמה פתוחה)',
    el('h3', { text: 'למה נכשלו' }),
    errors.length ? barList(errors.map((e) => ({ label: e.label, note: e.kind, value: e.value }))) : empty('לא היו שגיאות בתקופה הזו.'),
    el('h3', { text: 'הרשמה במייל' }),
    ok.length ? barList(ok) : empty('עוד אין הרשמות במייל.'),
    el('h3', { text: 'כניסה עם Google' }),
    googleClicks || google.length || googleErrors
      ? barList([
          { label: 'לחצו על "המשך עם Google"', value: googleClicks },
          ...google,
          { label: 'נכשלו או ביטלו', value: googleErrors },
        ])
      : empty('עוד אין כניסות עם Google.'),
  );
}

function hoursCard(data) {
  const points = data.hours.map((h) => ({
    label: String(h.hour),
    title: `${String(h.hour).padStart(2, '0')}:00–${String(h.hour).padStart(2, '0')}:59`,
    value: h.views,
    rows: [['כניסות', fmt(h.views)]],
  }));
  return card(
    'שעות הכניסה',
    'כניסות לדף לפי שעה ביום (שעון ישראל)',
    sumOf(data.hours, 'views') ? columnChart(points, { height: 170, name: 'כניסות לפי שעה' }) : empty(),
    tableView([{ label: 'שעה' }, { label: 'כניסות', num: true }], points.map((p) => [p.title, fmt(p.value)])),
  );
}

function referrersCard(data) {
  return card(
    'אתרים שהפנו לדף',
    'כשהדפדפן מוסר מאיפה הגיעו (סריקת QR בדרך כלל לא מוסרת)',
    data.referrers.length ? barList(data.referrers.map((r) => ({ label: r.referrer, value: r.views }))) : empty('אין הפניות מאתרים אחרים.'),
  );
}

const PHONE_RE = /^\+?[0-9]{9,15}$/;

// A phone number as the leads dashboard shows it: 050-1234567.
function phoneLabel(phone) {
  return /^05\d{8}$/.test(phone) ? `${phone.slice(0, 3)}-${phone.slice(3)}` : phone;
}

function leadsCard(data) {
  const all = leadsOf(data).leads;
  const total = leadsOf(data).in_range;
  const search = el('input', { type: 'search', class: 'search', 'aria-label': 'חיפוש לפי שם, אימייל או טלפון', placeholder: 'חיפוש לפי שם, אימייל או טלפון', autocomplete: 'off' });
  const holder = el('div', {});
  const count = el('p', { class: 'sub' });

  const headers = [
    { label: 'נשלח' },
    { label: 'שם' },
    { label: 'אימייל', ltr: true },
    { label: 'טלפון', ltr: true },
    { label: 'מקור' },
    { label: 'טופס' },
  ];
  const visible = () => {
    const q = search.value.trim().toLowerCase();
    if (!q) return all;
    const digits = q.replace(/[^0-9+]/g, '');
    return all.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        r.email.includes(q) ||
        (digits.length >= 3 && r.phone.includes(digits)),
    );
  };
  const redraw = () => {
    const rows = visible();
    count.textContent =
      rows.length === all.length
        ? 'מי שהשאיר שם, אימייל וטלפון ואישר את התנאים — לשליחת הקישור בהשקה'
        : `מוצגים ${fmt(rows.length)} מתוך ${fmt(all.length)}`;
    holder.replaceChildren(
      rows.length
        ? table(
            headers,
            rows.map((r) => [stamp(r.created_at), r.full_name, r.email, phoneLabel(r.phone), sourceLabel(r.source), LABELS.form[r.form] ?? '']),
            { tall: true },
          )
        : empty(all.length ? 'לא נמצאו לידים שמתאימים לחיפוש.' : 'עוד אין לידים בתקופה הזו.'),
    );
  };
  search.addEventListener('input', redraw);
  redraw();

  const head = el(
    'div',
    { class: 'card-head' },
    el('div', {}, el('h2', { text: `הלידים (${fmt(total)})` }), count),
    all.length
      ? el(
          'div',
          { class: 'actions' },
          el('button', { type: 'button', class: 'btn btn-quiet btn-small', onclick: () => downloadLeadsCsv(visible()), text: 'הורדה לאקסל (CSV)' }),
          el('button', {
            type: 'button',
            class: 'btn btn-quiet btn-small',
            onclick: (e) => copy(visible().map((r) => r.email).join(', '), e.currentTarget, 'העתקת המיילים'),
            text: 'העתקת המיילים',
          }),
          el('button', {
            type: 'button',
            class: 'btn btn-quiet btn-small',
            onclick: (e) => copy(visible().map((r) => r.phone).join(', '), e.currentTarget, 'העתקת הטלפונים'),
            text: 'העתקת הטלפונים',
          }),
        )
      : null,
  );
  return el('section', { class: 'card solo' }, head, all.length ? search : null, holder);
}

function accountsListCard(data) {
  if (!data.signups.length) return null;
  const rows = data.signups;
  const yes = (value) => el('span', { class: value ? 'yes' : 'no', text: value ? 'כן' : 'לא' });
  const head = el(
    'div',
    { class: 'card-head' },
    el('div', {}, el('h2', { text: `חשבונות באתר (${fmt(rows.length)})` }), el('p', { class: 'sub', text: 'חשבונות שנפתחו באתר דרך ההרשמה המוקדמת' })),
    rows.length
      ? el(
          'div',
          { class: 'actions' },
          el('button', { type: 'button', class: 'btn btn-quiet btn-small', onclick: () => downloadAccountsCsv(rows), text: 'הורדה לאקסל (CSV)' }),
          el('button', {
            type: 'button',
            class: 'btn btn-quiet btn-small',
            onclick: (e) => copy(rows.filter((r) => r.email).map((r) => r.email).join(', '), e.currentTarget, 'העתקת כל המיילים'),
            text: 'העתקת כל המיילים',
          }),
        )
      : null,
  );
  return el(
    'section',
    { class: 'card solo' },
    head,
    rows.length
      ? table(
          [
            { label: 'נרשם/ה' },
            { label: 'אימייל', ltr: true },
            { label: 'שם' },
            { label: 'דרך' },
            { label: 'מקור' },
            { label: 'מייל מאומת' },
            { label: 'השלים/ה שאלון' },
          ],
          rows.map((r) => [
            stamp(r.created_at),
            r.email ?? '',
            r.full_name ?? '',
            (r.method === 'google' ? 'Google' : 'מייל') + (r.existing_account ? ' (חשבון קיים)' : ''),
            sourceLabel(r.source),
            yes(r.email_confirmed_at),
            yes(r.onboarded_at),
          ]),
          { tall: true },
        )
      : empty('עוד אין נרשמים בתקופה הזו.'),
  );
}

function linksCard() {
  const qr = `${LANDING}?src=qr`;
  const custom = el('input', { type: 'text', 'aria-label': 'שם המקור', placeholder: 'qr-campus-a', maxlength: 40, spellcheck: 'false' });
  const out = el('code', { text: `${LANDING}?src=…` });
  const copyBtn = el('button', { type: 'button', class: 'btn btn-quiet btn-small', text: 'העתקה' });
  const link = () => {
    const value = custom.value.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    return value ? `${LANDING}?src=${value}` : '';
  };
  custom.addEventListener('input', () => {
    out.textContent = link() || `${LANDING}?src=…`;
  });
  copyBtn.addEventListener('click', () => link() && copy(link(), copyBtn, 'העתקה'));
  return el(
    'section',
    { class: 'card solo' },
    el('h2', { text: 'קישורים למעקב' }),
    el('p', {
      class: 'sub',
      text: 'כדי לדעת כמה הגיעו מכל מקום, כל קוד QR או פרסום מקבל קישור עם מקור משלו. רק אותיות באנגלית, ספרות, נקודה ומקף.',
    }),
    el(
      'div',
      { class: 'links' },
      el(
        'div',
        { class: 'link-row' },
        el('span', { text: 'קוד ה-QR:' }),
        el('code', { text: qr }),
        el('button', { type: 'button', class: 'btn btn-quiet btn-small', onclick: (e) => copy(qr, e.currentTarget, 'העתקה'), text: 'העתקה' }),
      ),
      el('div', { class: 'link-row' }, el('span', { text: 'מקור אחר:' }), custom, out, copyBtn),
    ),
  );
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
async function copy(text, button, label) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'הועתק ✓';
  } catch {
    button.textContent = 'ההעתקה נכשלה';
  }
  setTimeout(() => {
    button.textContent = label;
  }, 1800);
}

// A cell for CSV. Text that starts with = + - @ would run as a formula in Excel,
// so it gets a leading apostrophe. Phone numbers are digits only (checked by
// the database): written as ="05…" so Excel keeps the leading zero.
function csvCell(value, { phone = false } = {}) {
  const text = String(value ?? '');
  if (phone && PHONE_RE.test(text)) return `"=""${text}"""`;
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function saveCsv(lines, name) {
  // BOM: Excel opens UTF-8 (Hebrew) correctly.
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `${name}-${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function downloadLeadsCsv(rows) {
  const lines = [
    ['נשלח', 'שם', 'אימייל', 'טלפון', 'מקור', 'טופס', 'אישר תנאים'].map((h) => csvCell(h)).join(','),
    ...rows.map((r) =>
      [
        csvCell(stamp(r.created_at)),
        csvCell(r.full_name),
        csvCell(r.email),
        csvCell(r.phone, { phone: true }),
        csvCell(sourceLabel(r.source)),
        csvCell(LABELS.form[r.form] ?? ''),
        csvCell(stamp(r.consent_at)),
      ].join(','),
    ),
  ];
  saveCsv(lines, 'stugether-leads');
}

function downloadAccountsCsv(rows) {
  const cell = csvCell;
  const lines = [
    ['נרשם/ה', 'אימייל', 'שם', 'דרך', 'חשבון קיים', 'מקור', 'מייל מאומת', 'השלים/ה שאלון', 'כניסה אחרונה'],
    ...rows.map((r) => [
      stamp(r.created_at),
      r.email,
      r.full_name,
      r.method === 'google' ? 'Google' : 'מייל',
      r.existing_account ? 'כן' : 'לא',
      sourceLabel(r.source),
      r.email_confirmed_at ? 'כן' : 'לא',
      r.onboarded_at ? 'כן' : 'לא',
      stamp(r.last_sign_in_at),
    ]),
  ];
  saveCsv(lines.map((l) => l.map((c) => cell(c)).join(',')), 'stugether-accounts');
}

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------
class AuthError extends Error {}

async function fetchStats(password, range) {
  let res;
  try {
    res = await fetch(`${API}/api/early-access/stats?days=${encodeURIComponent(range)}`, {
      headers: { Authorization: `Bearer ${password}` },
      cache: 'no-store',
    });
  } catch {
    throw Object.assign(new Error('network'), { code: 'network' });
  }
  if (res.status === 401) throw new AuthError('unauthorized');
  const body = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(body?.error ?? 'failed'), { code: body?.error ?? 'failed' });
  return body;
}

const ERRORS = {
  network: 'אין חיבור לשרת של האתר. בדקו את החיבור לאינטרנט ונסו שוב.',
  not_configured: 'הדשבורד עוד לא הופעל בשרת: חסרה הסיסמה (EARLY_ACCESS_STATS_PASSWORD) בהגדרות האתר ב-Vercel.',
  not_ready: 'מסד הנתונים עוד לא עודכן (ה-migrations של המעקב והלידים לא הורצו ב-Supabase).',
  failed: 'טעינת הנתונים נכשלה. נסו שוב בעוד רגע.',
};

function setStatus(message) {
  const status = document.getElementById('status');
  status.textContent = message ?? '';
  status.hidden = !message;
}

let linksNode = null;

function render(data) {
  const dashboard = document.getElementById('dashboard');
  // A refresh keeps open table views open (and the links card as it is).
  const open = [...dashboard.querySelectorAll('details')].map((d) => d.open);
  linksNode ??= linksCard();
  dashboard.replaceChildren(
    ...[
      headline(data),
      leadsCard(data),
      funnelCard(data),
      dailyCards(data),
      el('div', { class: 'grid' }, sourcesCard(data), devicesCard(data)),
      el('div', { class: 'grid' }, engagementCard(data), formResultsCard(data)),
      el('div', { class: 'grid' }, hoursCard(data), referrersCard(data)),
      accountsCard(data),
      accountsListCard(data),
      linksNode,
    ].filter(Boolean),
  );
  dashboard.querySelectorAll('details').forEach((d, i) => {
    if (open[i]) d.open = true;
  });
  const range = RANGES.find((r) => r.value === state.range)?.label ?? '';
  document.getElementById('updated').textContent =
    `${range}: ${longDay(data.since)} – ${longDay(data.until)} · עודכן ב-${stamp(data.generated_at)} · מתעדכן לבד כל דקה`;
}

async function load() {
  if (!state.password) return;
  const content = document.getElementById('content');
  content.classList.add('is-loading');
  const request = fetchStats(state.password, state.range);
  state.inflight = request;
  try {
    const data = await request;
    if (state.inflight !== request) return;
    state.data = data;
    setStatus(null);
    render(data);
  } catch (err) {
    if (state.inflight !== request) return;
    if (err instanceof AuthError) {
      logout('הסיסמה השתנתה. צריך להיכנס מחדש.');
      return;
    }
    setStatus(ERRORS[err.code] ?? ERRORS.failed);
  } finally {
    if (state.inflight === request) content.classList.remove('is-loading');
  }
}

function renderRange() {
  const group = document.getElementById('range');
  group.replaceChildren(
    ...RANGES.map((r) =>
      el('button', {
        type: 'button',
        role: 'radio',
        'aria-checked': String(r.value === state.range),
        tabindex: r.value === state.range ? 0 : -1,
        text: r.label,
        onclick: () => {
          state.range = r.value;
          localStorage.setItem(RANGE_KEY, r.value);
          renderRange();
          load();
        },
      }),
    ),
  );
  group.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const i = RANGES.findIndex((r) => r.value === state.range);
    // RTL: the right arrow goes to the previous option.
    const next = RANGES[(i + (e.key === 'ArrowLeft' ? 1 : -1) + RANGES.length) % RANGES.length];
    state.range = next.value;
    localStorage.setItem(RANGE_KEY, next.value);
    renderRange();
    group.querySelector('[aria-checked="true"]').focus();
    load();
  };
}

function showApp(initial) {
  document.getElementById('login').hidden = true;
  document.getElementById('app').hidden = false;
  renderRange();
  if (initial) render(initial);
  else load();
  clearInterval(state.timer);
  state.timer = setInterval(() => {
    if (document.visibilityState === 'visible') load();
  }, REFRESH_MS);
}

function logout(message) {
  state.password = null;
  state.data = null;
  clearInterval(state.timer);
  sessionStorage.removeItem(PASSWORD_KEY);
  localStorage.removeItem(PASSWORD_KEY);
  document.getElementById('dashboard').replaceChildren();
  document.getElementById('app').hidden = true;
  document.getElementById('login').hidden = false;
  document.getElementById('login-error').textContent = message ?? '';
  document.getElementById('password').value = '';
  document.getElementById('password').focus();
}

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = document.getElementById('password').value;
  const error = document.getElementById('login-error');
  const button = e.currentTarget.querySelector('button[type="submit"]');
  if (!password) {
    error.textContent = 'נא להקליד סיסמה';
    return;
  }
  error.textContent = '';
  button.disabled = true;
  button.textContent = 'בודק…';
  try {
    const data = await fetchStats(password, state.range);
    state.password = password;
    const remember = document.getElementById('remember').checked;
    (remember ? localStorage : sessionStorage).setItem(PASSWORD_KEY, password);
    state.data = data;
    showApp(data);
  } catch (err) {
    error.textContent = err instanceof AuthError ? 'הסיסמה שגויה' : (ERRORS[err.code] ?? ERRORS.failed);
  } finally {
    button.disabled = false;
    button.textContent = 'כניסה';
  }
});

document.getElementById('refresh').addEventListener('click', load);
document.getElementById('logout').addEventListener('click', () => logout());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.password) load();
});
window.addEventListener('scroll', hideTooltip, { passive: true });

// Start
state.range = RANGES.some((r) => r.value === localStorage.getItem(RANGE_KEY)) ? localStorage.getItem(RANGE_KEY) : 'all';
state.password = sessionStorage.getItem(PASSWORD_KEY) ?? localStorage.getItem(PASSWORD_KEY);
if (state.password) {
  showApp();
} else {
  document.getElementById('login').hidden = false;
  document.getElementById('password').focus();
}
