// Notice-only cookie banner (decided 30.12.2026 with the client's lawyer):
// informs and links the privacy policy; it does not gate the Meta Pixel.
// Same storage key as the app's banner (components/legal/cookie-notice.tsx).
(function () {
  var KEY = 'sg_cookie_notice_v1';
  try { if (localStorage.getItem(KEY) === '1') return; } catch (e) {}

  var style = document.createElement('style');
  style.textContent =
    '.sg-cookie{position:fixed;inset-inline:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:10000;' +
    'max-width:640px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;padding:16px 18px;' +
    'background:#fff;color:#0f1b33;border-radius:18px;box-shadow:0 10px 34px rgba(0,0,0,.35);' +
    'font:15px/1.6 Rubik,system-ui,sans-serif;direction:rtl;text-align:start}' +
    '.sg-cookie p{margin:0;flex:1 1 260px}' +
    '.sg-cookie a{color:#2563eb;font-weight:600;text-decoration:underline;text-underline-offset:3px}' +
    '.sg-cookie button{flex:0 0 auto;border:0;border-radius:999px;padding:10px 26px;background:#2563eb;color:#fff;' +
    'font:600 15px Rubik,system-ui,sans-serif;cursor:pointer}' +
    '.sg-cookie button:focus-visible,.sg-cookie a:focus-visible{outline:3px solid #22d3ee;outline-offset:2px}';
  document.head.appendChild(style);

  var box = document.createElement('section');
  box.className = 'sg-cookie';
  box.setAttribute('role', 'region');
  box.setAttribute('aria-label', 'הודעה על שימוש בעוגיות');
  box.innerHTML =
    '<p>אנחנו משתמשים בעוגיות ובטכנולוגיות דומות, כולל <span lang="en">Meta Pixel</span>, כדי שהאתר יעבוד, ' +
    'כדי למדוד את השימוש בו ולשיפור הפרסום שלנו. המשך הגלישה מהווה הסכמה לכך. ' +
    '<a href="https://www.stugether.net/privacy">למידע נוסף במדיניות הפרטיות</a></p>' +
    '<button type="button">הבנתי</button>';
  box.querySelector('button').addEventListener('click', function () {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    box.remove();
  });

  function mount() { document.body.appendChild(box); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
