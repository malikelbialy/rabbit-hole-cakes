{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- intro: falling into the rabbit hole ---------- */
const intro = $('#intro');
let seen = false;
try { seen = sessionStorage.getItem('rh_intro') === '1'; } catch (e) { /* no storage */ }
function endIntro() {
  if (!intro || intro.classList.contains('gone')) return;
  intro.classList.add('gone');
  document.body.classList.remove('intro-on');
  document.body.classList.add('ready');
  try { sessionStorage.setItem('rh_intro', '1'); } catch (e) { /* no storage */ }
  setTimeout(() => intro.remove(), 900);
}
if (calm || seen) { intro.remove(); document.body.classList.add('ready'); }
else {
  document.body.classList.add('intro-on');
  intro.addEventListener('click', endIntro);
  setTimeout(endIntro, 2300);
}

/* ---------- scroll reveal + fall indicator ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
function watchReveal(root = document) { root.querySelectorAll('.reveal:not(.in)').forEach((el, i) => { el.style.setProperty('--d', (i % 6) * 70 + 'ms'); io.observe(el); }); }

const dot = $('#fallDot'), hole = $('#heroHole'), top = $('#top');
let ticking = false;
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  const p = max > 0 ? scrollY / max : 0;
  dot.style.setProperty('--p', p.toFixed(4));
  top.classList.toggle('solid', scrollY > 40);
  if (!calm && hole && scrollY < innerHeight) hole.style.setProperty('--y', (scrollY * 0.12).toFixed(1) + 'px');
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

/* ---------- countdown to 2027 ---------- */
const target = new Date(SHOP.newYear).getTime();
const pad = n => String(n).padStart(2, '0');
function tick() {
  let ms = target - Date.now();
  if (ms <= 0) {
    $('#countLabel').textContent = 'كل عام وأنتم بخير، مجموعة 2027 متوفرة الآن';
    $('.count-row').hidden = true;
    return;
  }
  const d = Math.floor(ms / 864e5); ms -= d * 864e5;
  const h = Math.floor(ms / 36e5); ms -= h * 36e5;
  const m = Math.floor(ms / 6e4); ms -= m * 6e4;
  $('#cd-d').textContent = pad(d); $('#cd-h').textContent = pad(h);
  $('#cd-m').textContent = pad(m); $('#cd-s').textContent = pad(Math.floor(ms / 1e3));
  setTimeout(tick, 1000);
}
tick();

/* ---------- product rendering ---------- */
const byId = id => PRODUCTS.find(p => p.id === id);
const sold = id => isSoldOut(id);

function addBtn(p, label = 'أضف للسلة') {
  return sold(p.id)
    ? `<button class="btn btn-sold" disabled>نفدت الكمية</button>`
    : `<button class="btn btn-add" data-add="${p.id}">${label}</button>`;
}

function renderFeature() {
  const p = byId('clock-cake');
  $('#feature').innerHTML = `
    <div class="feature-img"><img src="${p.img}" alt="${esc(p.name)}" width="402" height="361" loading="lazy"><span class="badge">${esc(p.badge)}</span></div>
    <div class="feature-body">
      <h3>${esc(p.name)} <small>${esc(p.size)}</small></h3>
      <p>${esc(p.desc)}</p>
      <ul class="notes">${p.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
      <fieldset class="opts"><legend>اللون</legend><div class="chips">${p.colors.map((c, i) => `<label class="chip"><input type="radio" name="clockColor" value="${esc(c)}"${i ? '' : ' checked'}><span>${esc(c)}</span></label>`).join('')}</div></fieldset>
      <div class="buy"><p class="price">${sar(priceOf(p))}</p>${addBtn(p)}</div>
    </div>`;
}

function card(p) {
  return `<article class="card${sold(p.id) ? ' is-sold' : ''}">
    <div class="card-img"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy" width="448" height="254"></div>
    <h4>${esc(p.name)}</h4>
    <p class="muted">${esc(p.desc)}</p>
    <div class="buy"><p class="price">${sar(priceOf(p))}<small> · ${esc(p.size)}</small></p>${addBtn(p, 'أضف')}</div>
  </article>`;
}
function renderRail() { $('#nyRail').innerHTML = PRODUCTS.filter(p => p.group === 'ny' && p.id !== 'clock-cake').map(card).join(''); }

function renderCakes() {
  $('#cakeList').innerHTML = PRODUCTS.filter(p => p.group === 'daily').map((p, i) => `
    <article class="cake reveal${i % 2 ? ' flip' : ''}${sold(p.id) ? ' is-sold' : ''}">
      <div class="cake-img"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy" width="402" height="361"></div>
      <div class="cake-body">
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.desc)}</p>
        <ul class="notes">${p.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
        <label class="field slim"><span>الحشوة</span>
          <select data-filling="${p.id}">${FILLINGS.map(f => `<option>${esc(f)}</option>`).join('')}</select></label>
        <div class="buy"><p class="price">${sar(priceOf(p))}<small> · ${esc(p.size)}</small></p>${addBtn(p)}</div>
      </div>
    </article>`).join('');
}

const ICONS = {
  card: '<path d="M4 7h16v11H4z"/><path d="M4 7l8 6 8-6"/>',
  candles: '<path d="M8 21V11h3v10M13 21V9h3v12"/><path d="M9.5 8q-1.5-2 0-4q1.5 2 0 4M14.5 6q-1.5-2 0-4q1.5 2 0 4"/><path d="M5 21h14"/>',
  hat: '<path d="M6 20l6-16 6 16z"/><path d="M8 15h8M10 10h4"/><circle cx="12" cy="3" r="1.2"/>',
  balloon: '<ellipse cx="12" cy="9" rx="5.5" ry="6.5"/><path d="M12 15.5l-1 1.5h2zM12 17c0 2-2 2.5-1 5"/>'
};
function renderAddons() {
  $('#addonRow').innerHTML = ADDONS.map(a => `
    <button class="addon reveal" data-addon="${a.id}">
      <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[a.icon]}</svg>
      <span>${esc(a.name)}</span><b>${sar(a.price)}</b>
    </button>`).join('');
}

/* ---------- cart ---------- */
let cart = store.get(STORE_KEYS.cart, []);
function saveCart() { store.set(STORE_KEYS.cart, cart); $('#cartCount').textContent = cart.reduce((n, i) => n + i.qty, 0); }
function addItem(item) {
  const key = item.id + '|' + JSON.stringify(item.opts || {});
  const hit = !item.custom && cart.find(i => i.key === key);
  if (hit) hit.qty++;
  else cart.push({ ...item, key: item.custom ? key + Date.now() : key, qty: 1 });
  saveCart();
  const c = $('#cartBtn'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  toast(`انضافت ${item.name} للسلة`);
}
const total = () => cart.reduce((s, i) => s + i.price * i.qty, 0);

document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]');
  if (a) {
    const p = byId(a.dataset.add);
    const opts = {};
    if (p.colors) opts['اللون'] = ($('input[name=clockColor]:checked') || {}).value || p.colors[0];
    const f = document.querySelector(`[data-filling="${p.id}"]`);
    if (f) opts['الحشوة'] = f.value;
    addItem({ id: p.id, name: p.name, price: priceOf(p), img: p.img, size: p.size, opts });
  }
  const ad = e.target.closest('[data-addon]');
  if (ad) { const x = ADDONS.find(z => z.id === ad.dataset.addon); addItem({ id: x.id, name: x.name, price: x.price, opts: {} }); }
  const r = e.target.closest('[data-rail]');
  if (r) $('#nyRail').scrollBy({ left: r.dataset.rail * 280, behavior: calm ? 'auto' : 'smooth' });
});
$('#nyRail').addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); $('#nyRail').scrollBy({ left: (e.key === 'ArrowLeft' ? -280 : 280), behavior: 'smooth' }); }
});

/* ---------- design builder ---------- */
$('#occasionChips').innerHTML = OCCASIONS.map((o, i) => `<label class="chip"><input type="radio" name="occasion" value="${esc(o)}"${i ? '' : ' checked'}><span>${esc(o)}</span></label>`).join('');
$('#fillingChips').innerHTML = FILLINGS.map((f, i) => `<label class="chip"><input type="radio" name="filling" value="${esc(f)}"${i ? '' : ' checked'}><span>${esc(f)}</span></label>`).join('');
const FILL_COLORS = { 'شوكوليت': '#5a2e1f', 'فراولة': '#e0577a', 'بلاكبيري': '#4b2150', 'كراميل': '#c98a3a' };
const today = new Date(); const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
$('#designDate').min = iso(today); $('#designDate').value = iso(today);

const msgInput = $('#msgInput');
function words(s) { return s.trim() ? s.trim().split(/\s+/).length : 0; }
msgInput.addEventListener('input', () => {
  const w = words(msgInput.value);
  $('#wordCount').textContent = `${w} / 3 كلمات`;
  $('#wordCount').classList.toggle('over', w > 3);
  $('#cakeMsg').textContent = msgInput.value.trim() || 'سنة حلوة';
});
$('#builder').addEventListener('change', e => {
  if (e.target.name === 'filling') $('#fillLine').style.stroke = FILL_COLORS[e.target.value];
});
let refImage = '';
const PICK = 'ارفع صورة، أو اسحبها هنا، أو الصقها Ctrl+V';
function readAsDataURL(f) {
  return new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(f); });
}
async function takeFile(f) {
  const err = $('#designError');
  if (!f) return;
  if (f.size > 25e6) { err.textContent = 'الصورة أكبر من 25 ميجا، اختار صورة أصغر.'; return; }
  err.textContent = '';
  $('#fileName').textContent = 'جاري تجهيز الصورة…';
  const note = $('#refNote'), img = $('#refPreview');
  try {
    // Any format the browser can draw gets shrunk to a light JPEG.
    const url = URL.createObjectURL(f);
    try { refImage = await shrink(url); } finally { URL.revokeObjectURL(url); }
    img.src = refImage; img.hidden = false; note.hidden = true;
  } catch (e) {
    // Formats the browser can't show (e.g. HEIC on Windows) are kept as they are.
    refImage = f.size <= 4e6 ? await readAsDataURL(f).catch(() => '') : '';
    img.hidden = true; img.removeAttribute('src');
    note.hidden = false;
    note.textContent = refImage ? 'الصورة اترفعت، والمعاينة مش متاحة للنوع ده بس الفريق هيشوفها.' : 'الصورة اتسجّلت باسمها، ابعتها للفريق لما يكلّموك.';
  }
  $('#refWrap').hidden = false;
  $('#fileName').textContent = '✓ ' + (f.name || 'صورة من الحافظة');
  $('#dropZone').classList.add('has');
}
const picker = $('#designFile');
$('#fileName').addEventListener('click', () => picker.click());
picker.addEventListener('change', () => { takeFile(picker.files[0]); picker.value = ''; });
const dz = $('#dropZone');
['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('over'); }));
['dragleave', 'drop'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.remove('over'); }));
dz.addEventListener('drop', e => takeFile(e.dataTransfer && e.dataTransfer.files[0]));
$('#builder').addEventListener('paste', e => {
  const f = [...(e.clipboardData ? e.clipboardData.files : [])][0];
  if (f) { e.preventDefault(); takeFile(f); }
});
$('#removeRef').addEventListener('click', () => {
  refImage = ''; $('#refWrap').hidden = true; $('#refPreview').removeAttribute('src');
  $('#fileName').textContent = PICK; dz.classList.remove('has');
});
function shrink(src) {
  return new Promise((ok, fail) => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, 640 / Math.max(im.width, im.height));
      const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k;
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/jpeg', 0.75));
    };
    im.onerror = fail;
    setTimeout(() => fail(new Error('timeout')), 6000);
    im.src = src;
  });
}
$('#builder').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target), err = $('#designError');
  if (words(msgInput.value) > 3) { err.textContent = 'الكتابة على الكيكة 3 كلمات بحد أقصى.'; msgInput.focus(); return; }
  if (!$('#designDate').value || $('#designDate').value < iso(today)) { err.textContent = 'اختار تاريخ من النهارده أو بعده.'; return; }
  err.textContent = '';
  addItem({
    id: 'custom', custom: true, name: 'كيكة تصميم خاص', price: 0, size: f.get('size'), img: refImage,
    opts: { 'المناسبة': f.get('occasion'), 'المقاس': f.get('size'), 'الحشوة': f.get('filling'), 'الكتابة': msgInput.value.trim() || '—', 'التاريخ': $('#designDate').value }
  });
  openDrawer();
});


/* ---------- phone sign-in (SMS code) ---------- */
// Renders the two-stage login into `box`; calls done(user) after the code is confirmed.
function renderLogin(box, done) {
  box.innerHTML = `<form class="login" novalidate>
      <p class="muted">سجّل برقم جوالك، ويوصلك كود تأكيد برسالة.</p>
      <label class="field"><span>رقم الجوال</span><input name="phone" inputmode="tel" autocomplete="tel" placeholder="05xxxxxxxx" dir="ltr" required></label>
      <p class="form-error" role="alert"></p>
      <button class="btn btn-wine wide" type="submit" id="sendCodeBtn">أرسل الكود</button>
    </form>`;
  const form = box.querySelector('form'), er = box.querySelector('.form-error');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const phone = form.elements.phone.value.replace(/\s/g, '');
    if (!/^05\d{8}$/.test(phone)) return showErr(er, 'رقم الجوال لازم يبدأ بـ 05 ويكون 10 أرقام.', form.elements.phone);
    const b = form.querySelector('button'); b.disabled = true; b.textContent = 'جاري الإرسال…';
    try {
      const r = await API.sendCode(phone, b);
      renderCode(box, phone, r, done);
    } catch (err) {
      b.disabled = false; b.textContent = 'أرسل الكود';
      showErr(er, 'ما قدرناش نرسل الكود. تأكد من الرقم وجرّب تاني.');
    }
  });
}
function renderCode(box, phone, r, done) {
  box.innerHTML = `<form class="login" novalidate>
      <p class="muted">كتبنا الكود اللي وصل على <b dir="ltr">${esc(phone)}</b></p>
      ${r.demo ? `<p class="demo-code">نسخة تجريبية: الرسالة مش بتتبعت، والكود هو <b dir="ltr">${esc(r.code)}</b></p>` : ''}
      <label class="field"><span>كود التأكيد</span><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr" class="otp" required></label>
      <p class="form-error" role="alert"></p>
      <button class="btn btn-wine wide" type="submit">تأكيد</button>
      <button class="link" type="button" data-change>غيّر الرقم</button>
    </form>`;
  const form = box.querySelector('form'), er = box.querySelector('.form-error');
  form.elements.code.focus();
  form.querySelector('[data-change]').addEventListener('click', () => renderLogin(box, done));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const code = form.elements.code.value.trim();
    if (!/^\d{6}$/.test(code)) return showErr(er, 'الكود 6 أرقام.', form.elements.code);
    const b = form.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'جاري التأكيد…';
    try { const u = await API.verifyCode(code); toast('أهلاً بيك 👋'); done(u); }
    catch (err) { b.disabled = false; b.textContent = 'تأكيد'; showErr(er, 'الكود غلط أو انتهى، جرّب تاني.', form.elements.code); }
  });
}

const acct = $('#acct');
function openAcct() { acct.hidden = false; renderAcct(); setTimeout(() => (acct.querySelector('input,button.btn') || acct).focus(), 30); }
function closeAcct() { acct.hidden = true; $('#acctBtn').focus(); }
$('#acctBtn').addEventListener('click', openAcct);
$('#closeAcct').addEventListener('click', closeAcct);
acct.addEventListener('click', e => { if (e.target === acct) closeAcct(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !acct.hidden) closeAcct(); });

const STATUS = { new: 'استلمنا الطلب', kitchen: 'في المطبخ', ready: 'جاهز', out: 'في الطريق', done: 'تم التسليم' };
async function renderAcct() {
  const box = $('#acctBody'), u = API.currentUser();
  if (!u) { $('#acctTitle').textContent = 'تسجيل الدخول'; return renderLogin(box, () => renderAcct()); }
  $('#acctTitle').textContent = u.name ? `أهلاً ${u.name}` : 'حسابي';
  box.innerHTML = `<p class="muted" dir="ltr">${esc(u.phone)}</p>
    <form class="name-row" id="nameForm"><label class="field"><span>اسمك</span><input name="n" value="${esc(u.name)}" autocomplete="name"></label><button class="btn btn-line-wine">حفظ</button></form>
    <h3>طلباتي</h3><div class="my-orders" id="myOrders"><p class="muted">جاري التحميل…</p></div>
    <button class="link" id="logout">تسجيل خروج</button>`;
  $('#nameForm').addEventListener('submit', async e => { e.preventDefault(); await API.setName(e.target.n.value.trim()); toast('اتحفظ الاسم'); renderAcct(); });
  $('#logout').addEventListener('click', async () => { await API.logout(); renderAcct(); });
  const list = await API.myOrders();
  $('#myOrders').innerHTML = list.length ? list.map(o => `<div class="mo"><b dir="ltr">${esc(o.id)}</b><span>${esc(o.date)} · ${sar(o.total)}</span><em class="st-${esc(o.status)}">${esc(STATUS[o.status] || o.status)}</em></div>`).join('')
    : '<p class="muted">لسه ما طلبتش حاجة.</p>';
}
API.onUser(u => { $('#acctLabel').textContent = u ? (u.name || 'حسابي') : 'دخول'; });

/* ---------- drawer + checkout ---------- */
const drawer = $('#drawer'), scrim = $('#scrim'), body = $('#drawerBody'), foot = $('#drawerFoot');
let step = 0, lastFocus = null;
const details = store.get('rh_details', {});
function openDrawer() {
  lastFocus = document.activeElement;
  step = 0; renderStep();
  drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
  scrim.hidden = false; requestAnimationFrame(() => scrim.classList.add('on'));
  document.body.classList.add('lock'); drawer.focus();
}
function closeDrawer() {
  drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
  scrim.classList.remove('on'); setTimeout(() => { scrim.hidden = true; }, 300);
  document.body.classList.remove('lock'); if (lastFocus) lastFocus.focus();
}
$('#cartBtn').addEventListener('click', openDrawer);
$('#closeDrawer').addEventListener('click', closeDrawer);
scrim.addEventListener('click', closeDrawer);
addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer(); });

function setSteps(t) { $('#drawerTitle').textContent = t; $$('#steps li').forEach((li, i) => li.classList.toggle('on', i <= step)); $('#steps').hidden = step > 2; }
const optText = o => Object.entries(o || {}).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(' · ');

function renderStep() {
  if (step === 0) {
    setSteps('سلتك');
    if (!cart.length) {
      body.innerHTML = `<div class="empty"><svg viewBox="0 0 80 110" aria-hidden="true"><path d="M28 52c-6-14-8-36-2-46 5-7 11 6 11 20 0 9-1 18-3 26M52 52c6-14 8-36 2-46-5-7-11 6-11 20 0 9 1 18 3 26"/><ellipse cx="40" cy="74" rx="24" ry="22"/></svg><p>السلة فاضية لسه.</p><a class="btn btn-wine" href="#ny" data-close>شوف مجموعة 2027</a></div>`;
      foot.innerHTML = '';
      body.querySelector('[data-close]').addEventListener('click', closeDrawer);
      return;
    }
    body.innerHTML = `<ul class="lines">${cart.map((i, n) => `
      <li>
        ${/^(assets\/|data:image\/(jpeg|png|webp|gif))/.test(i.img || '') ? `<img src="${i.img}" alt="" width="64" height="64">` : '<span class="ph" aria-hidden="true">+</span>'}
        <div><b>${esc(i.name)}</b><small>${optText(i.opts)}</small><span>${i.price ? sar(i.price) : 'السعر يتأكد بعد مراجعة التصميم'}</span></div>
        <div class="qty"><button data-q="${n}" data-d="1" aria-label="زيادة">+</button><output>${i.qty}</output><button data-q="${n}" data-d="-1" aria-label="${i.qty > 1 ? 'تقليل' : 'حذف'}">${i.qty > 1 ? '−' : '×'}</button></div>
      </li>`).join('')}</ul>`;
    foot.innerHTML = `<p class="sum"><span>المجموع</span><b>${sar(total())}</b></p><button class="btn btn-wine wide" id="next">متابعة</button>`;
    body.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => {
      const it = cart[b.dataset.q]; it.qty += Number(b.dataset.d);
      if (it.qty < 1) cart.splice(b.dataset.q, 1);
      saveCart(); renderStep();
    }));
    $('#next').addEventListener('click', () => { step = 1; renderStep(); });
  } else if (step === 1) {
    setSteps('بيانات الطلب');
    const me = API.currentUser();
    if (!me) {
      setSteps('سجّل دخولك');
      foot.innerHTML = `<button class="btn btn-line-wine wide" id="back">رجوع للسلة</button>`;
      $('#back').addEventListener('click', () => { step = 0; renderStep(); });
      return renderLogin(body, () => renderStep());
    }
    details.phone = me.phone; if (!details.name && me.name) details.name = me.name;
    const v = k => esc(details[k] || '');
    body.innerHTML = `<form id="detailsForm" class="details" novalidate>
      <label class="field"><span>الاسم</span><input name="name" autocomplete="name" required value="${v('name')}"></label>
      <label class="field"><span>رقم الجوال <small>متأكد ✓</small></span><input name="phone" dir="ltr" readonly value="${v('phone')}"></label>
      <fieldset><legend>طريقة الاستلام</legend><div class="chips">
        <label class="chip"><input type="radio" name="method" value="delivery"${details.method !== 'pickup' ? ' checked' : ''}><span>توصيل</span></label>
        <label class="chip"><input type="radio" name="method" value="pickup"${details.method === 'pickup' ? ' checked' : ''}><span>استلام من المحل</span></label>
      </div></fieldset>
      <div class="addr"${details.method === 'pickup' ? ' hidden' : ''}>
        <label class="field"><span>الحي</span><input name="district" autocomplete="address-level3" value="${v('district')}"></label>
        <label class="field"><span>العنوان أو رابط الموقع</span><input name="address" autocomplete="street-address" value="${v('address')}"></label>
      </div>
      <div class="two">
        <label class="field"><span>التاريخ</span><input type="date" name="date" min="${iso(today)}" value="${v('date') || iso(today)}" required></label>
        <label class="field"><span>الوقت</span><select name="slot">${CONFIG.slots.map(s => `<option${details.slot === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
      </div>
      <label class="field"><span>ملاحظة للفريق <small>اختياري</small></span><textarea name="note" rows="2">${v('note')}</textarea></label>
      <p class="form-error" id="detailsError" role="alert"></p>
    </form>`;
    foot.innerHTML = `<div class="two"><button class="btn btn-line-wine" id="back">رجوع</button><button class="btn btn-wine" id="next">الدفع</button></div>`;
    const form = $('#detailsForm');
    form.addEventListener('change', e => { if (e.target.name === 'method') form.querySelector('.addr').hidden = e.target.value === 'pickup'; });
    $('#back').addEventListener('click', () => { step = 0; renderStep(); });
    $('#next').addEventListener('click', () => {
      const d = Object.fromEntries(new FormData(form));
      const er = $('#detailsError');
      if (d.name.trim().length < 2) return showErr(er, 'اكتب اسمك.', form.elements.name);
      if (!/^05\d{8}$/.test(d.phone.replace(/\s/g, ''))) return showErr(er, 'رقم الجوال لازم يبدأ بـ 05 ويكون 10 أرقام.', form.elements.phone);
      if (d.method === 'delivery' && !d.district.trim()) return showErr(er, 'اكتب الحي عشان التوصيل.', form.elements.district);
      if (d.date < iso(today)) return showErr(er, 'اختار تاريخ من النهارده أو بعده.', form.elements.date);
      d.phone = d.phone.replace(/\s/g, '');
      Object.assign(details, d); store.set('rh_details', details);
      if (!API.currentUser().name) API.setName(d.name.trim());
      step = 2; renderStep();
    });
  } else if (step === 2) {
    setSteps('الدفع');
    const live = !!CONFIG.payment.publishableKey;
    const methods = [['mada', 'مدى'], ['applepay', 'Apple Pay'], ['creditcard', 'Visa / Mastercard']];
    body.innerHTML = `
      <div class="pay">${methods.map(([k, n], i) => `<label class="pay-opt${live ? '' : ' off'}"><input type="radio" name="pay" value="${k}"${live ? (i ? '' : ' checked') : ' disabled'}><span>${n}</span>${live ? '' : '<em>قريباً</em>'}</label>`).join('')}</div>
      ${live ? '<div id="payForm"></div>' : '<p class="hint">الدفع الإلكتروني هيتفعّل أول ما بوابة الدفع تتربط. الطلب هيوصل للفريق دلوقتي ويتأكد معاك الدفع.</p>'}
      <div class="recap">
        <p><span>${esc(details.name)}</span><span dir="ltr">${esc(details.phone)}</span></p>
        <p><span>${details.method === 'pickup' ? 'استلام من المحل' : 'توصيل · ' + esc(details.district)}</span><span>${esc(details.date)} · ${esc(details.slot)}</span></p>
        <p class="sum"><span>المجموع</span><b>${sar(total() + (details.method === 'delivery' ? CONFIG.deliveryFee : 0))}</b></p>
      </div>`;
    foot.innerHTML = `<div class="two"><button class="btn btn-line-wine" id="back">رجوع</button><button class="btn btn-wine" id="place">${live ? 'ادفع وأكّد الطلب' : 'تأكيد الطلب'}</button></div>`;
    $('#back').addEventListener('click', () => { step = 1; renderStep(); });
    $('#place').addEventListener('click', placeOrder);
  } else {
    setSteps('تم استلام طلبك');
  }
}
function showErr(el, msg, field) { el.textContent = msg; if (field) field.focus(); }

async function placeOrder() {
  const btn = $('#place'); btn.disabled = true; btn.classList.add('loading'); btn.textContent = 'جاري الإرسال…';
  try {
    const order = await API.placeOrder({
      customer: { name: details.name, phone: details.phone },
      method: details.method, district: details.district || '', address: details.address || '',
      date: details.date, slot: details.slot, note: details.note || '',
      items: cart.map(i => ({ id: i.id, name: i.name, price: i.price, qty: i.qty, opts: i.opts, ref: i.custom ? i.img : '' })),
      total: total() + (details.method === 'delivery' ? CONFIG.deliveryFee : 0)
    });
    if (CONFIG.payment.publishableKey && window.Payments) return Payments.start(order);
    cart = []; saveCart(); step = 3; renderStep();
    body.innerHTML = `<div class="done"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg>
      <h3>وصل طلبك للفريق</h3><p>رقم الطلب <b dir="ltr">${esc(order.id)}</b></p>
      <p class="muted">هنكلمك على ${esc(order.customer.phone)} نأكد التفاصيل والدفع.</p></div>`;
    foot.innerHTML = `<button class="btn btn-wine wide" id="finish">تمام</button>`;
    $('#finish').addEventListener('click', closeDrawer);
  } catch (e) {
    btn.disabled = false; btn.classList.remove('loading'); btn.textContent = 'حاول تاني';
    toast('ما قدرناش نرسل الطلب، جرّب تاني بعد شوية');
  }
}

/* ---------- toast ---------- */
let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); }

/* ---------- boot ---------- */
async function boot() {
  try { CATALOG = await API.getCatalog(); } catch (e) { /* keep defaults */ }
  renderFeature(); renderRail(); renderCakes(); renderAddons();
  saveCart(); watchReveal(); onScroll();
}
boot();
addEventListener('storage', e => {
  if (e.key === STORE_KEYS.stock || e.key === STORE_KEYS.prices) boot();
});
}
