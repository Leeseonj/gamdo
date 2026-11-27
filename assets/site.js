// Where the mail addresses go: a Google Form ("감도 사전 예약"). Empty = not connected: the form says so and sends nothing.
// FIELDS are that form's questions (mail address, page language, website — the website is optional).
var ENDPOINT = "https://docs.google.com/forms/d/e/1FAIpQLSe-ZAo96O6pG89TTbNX7Ctn5JjPDf_cBxU04PlvzZHzwzSNMQ/formResponse";
var FIELDS = { email: "entry.69807750", lang: "entry.1358474681", url: "entry.685152571" };

// sections come in once, when they reach the screen
(function () {
  var els = document.querySelectorAll('.sec, .end');
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('on'); }); return; }
  var io = new IntersectionObserver(function (xs) {
    xs.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('on'); io.unobserve(x.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  els.forEach(function (e) { io.observe(e); });
})();

// the big name is set once in site.css (--name). If it is changed, refit its size so it still spans the screen.
(function () {
  function fit() {
    var n = document.querySelector('.screen .name'); if (!n) return;
    var fs = parseFloat(getComputedStyle(n).fontSize), w = n.getBoundingClientRect().width, vw = document.documentElement.clientWidth;
    if (!w) return;
    var next = fs * (vw * 1.028) / w / vw * 100; // TONGIN's proportion: the word runs 2.8% past the width
    document.documentElement.style.setProperty('--fs', next.toFixed(2) + 'vw');
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();

// the reservation form: check the address, then either send it or say plainly that nothing is connected yet
var MSG = {
  ko: { badUrl: '홈페이지 주소를 확인해 주세요. 예: example.com', okUrl: '받았습니다. 첫 화면을 보고 한 줄 평을 메일로 보내 드리겠습니다.', bad: '메일 주소 형식을 확인해 주세요.', off: '아직 연결되지 않았습니다. 주소를 어디에도 보내지 않았습니다.', wait: '보내는 중입니다.', ok: '받았습니다. 열릴 때 한 번 알려 드리겠습니다.', fail: '보내지 못했습니다. 잠시 뒤 다시 해 주세요.' },
  en: { badUrl: 'Please check the website address, e.g. example.com', okUrl: 'Got it. I will look at the first screen and email you a one-line read.', bad: 'Please check the email address.', off: 'Not connected yet. Your address was not sent anywhere.', wait: 'Sending.', ok: 'Got it. We will write once, when it opens.', fail: 'Could not send. Please try again in a moment.' }
};
function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
// website is optional: empty is fine; otherwise it needs a dot and no spaces. Adds https:// when missing.
function normUrl(v) { v = v.trim(); if (!v) return ''; if (/\s/.test(v) || !/\.[a-z]{2,}/i.test(v)) return null; return /^https?:\/\//i.test(v) ? v : 'https://' + v; }
// one check that fails if the address test breaks
console.assert(validEmail('a@b.kr') && !validEmail('a@b') && !validEmail('a b@c.kr') && !validEmail(''), 'validEmail() is off');
console.assert(normUrl('') === '' && normUrl('machim.co.kr') === 'https://machim.co.kr' && normUrl('http://a.io/x') === 'http://a.io/x' && normUrl('abc') === null && normUrl('a b.com') === null, 'normUrl() is off');

(function () {
  var m = MSG[document.documentElement.lang] || MSG.ko;
  document.querySelectorAll('form.res').forEach(function (form) {
    var input = form.querySelector('input[type=email]'), url = form.querySelector('input[name=url]'), st = form.querySelector('.st'), btn = form.querySelector('button');
    function say(t, bad, el) { st.textContent = t; input.setAttribute('aria-invalid', bad && el !== url ? 'true' : 'false'); if (url) url.setAttribute('aria-invalid', bad && el === url ? 'true' : 'false'); }
    input.addEventListener('input', function () { if (input.getAttribute('aria-invalid') === 'true') say('', false); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.trim(), u = url ? normUrl(url.value) : '';
      if (u === null) { say(m.badUrl, true, url); url.focus(); return; }
      if (!validEmail(v)) { say(m.bad, true, input); input.focus(); return; }
      if (!ENDPOINT) { say(m.off, false); return; }
      say(m.wait, false); btn.disabled = true;
      var body = new URLSearchParams(); body.set(FIELDS.email, v); body.set(FIELDS.lang, document.documentElement.lang); if (u) body.set(FIELDS.url, u);
      // ponytail: Google Forms answers cross-site posts opaquely, so a completed request counts as received.
      // Only a network failure shows as an error. Move to a real endpoint if a confirmed receipt matters.
      fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', body: body })
        .then(function () { say(u ? m.okUrl : m.ok, false); form.reset(); })
        .catch(function () { say(m.fail, false); })
        .then(function () { btn.disabled = false; });
    });
  });
})();
