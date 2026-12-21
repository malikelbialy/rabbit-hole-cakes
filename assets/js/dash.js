{
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const isoDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const COLS = [
  ['new', 'جديد'], ['kitchen', 'في المطبخ'], ['ready', 'جاهز'], ['out', 'في الطريق'], ['done', 'تم التسليم']
];
const NEXT = { new: 'kitchen', kitchen: 'ready', ready: 'out', out: 'done' };
const NEXT_LABEL = { new: 'ابدأ التجهيز', kitchen: 'جاهز', ready: 'سلّم للمندوب', out: 'تم التسليم' };
const PAY = { awaiting: 'بانتظار الدفع', pending: 'جاري الدفع', paid: 'مدفوع' };

let orders = [], known = null, catalog = { soldOut: [], prices: {} };

/* ---------- gate ---------- */
$('#gateForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, err = $('#gateErr');
  try { await API.signIn(f.email.value, f.pass.value); err.textContent = ''; }
  catch (x) { err.textContent = 'البريد أو كلمة المرور غلط.'; }
});

let started = false;
async function start() {
  if (started) return; started = true;
  $('#demoBar').hidden = API.useFb;
  try { catalog = await API.getCatalog(); } catch (e) { /* defaults */ }
  renderProducts();
  API.watchOrders(list => {
    const ids = new Set(list.map(o => o.id));
    const fresh = known ? list.filter(o => !known.has(o.id)) : [];
    known = ids; orders = list;
    render(fresh.map(o => o.id));
    if (!document.activeElement || !document.activeElement.closest('#prodRows')) renderProducts();
    if (fresh.length) {
      toast(`طلب جديد ${fresh[0].id} من ${fresh[0].customer.name}`);
      document.title = `(${fresh.length}) طلب جديد · لوحة Rabbit Hole`;
      setTimeout(() => { document.title = 'لوحة Rabbit Hole'; }, 6000);
    }
  });
  clock(); setInterval(clock, 1000);
}

function clock() {
  const d = new Date();
  $('#clock').textContent = d.toLocaleString('ar-SA', { weekday: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' });
  const left = new Date(SHOP.newYear) - d;
  $('#dropCount').textContent = left > 0 ? `باقي ${Math.ceil(left / 864e5)} يوم على ليلة رأس السنة` : 'المجموعة متاحة في السنة الجديدة';
}

/* ---------- render ---------- */
function visible() {
  const q = $('#q').value.trim().toLowerCase(), day = $('#dayFilter').value, today = isoDay(new Date());
  return orders.filter(o => (day === 'all' || o.createdAt.slice(0, 10) === today || o.date === today) &&
    (!q || [o.id, o.customer.name, o.customer.phone].join(' ').toLowerCase().includes(q)));
}
$('#q').addEventListener('input', () => render([]));
$('#dayFilter').addEventListener('change', () => render([]));

function render(flash) {
  const today = isoDay(new Date());
  const todays = orders.filter(o => o.createdAt.slice(0, 10) === today);
  $('#kOrders').textContent = todays.length.toLocaleString('ar-SA');
  $('#kSales').textContent = sar(todays.reduce((s, o) => s + o.total, 0));
  $('#kKitchen').textContent = orders.filter(o => o.status === 'kitchen').length.toLocaleString('ar-SA');
  $('#kPay').textContent = orders.filter(o => o.payment !== 'paid' && o.status !== 'done').length.toLocaleString('ar-SA');

  // 2027 collection: quantities ordered per item
  const ny = PRODUCTS.filter(p => p.group === 'ny');
  const qty = id => orders.reduce((s, o) => s + o.items.filter(i => i.id === id).reduce((a, i) => a + i.qty, 0), 0);
  const counts = ny.map(p => [p, qty(p.id)]), max = Math.max(1, ...counts.map(c => c[1]));
  $('#dropBars').innerHTML = counts.map(([p, n]) => `<div class="bar-row"><span>${esc(p.name)}</span><div class="track"><i style="width:${(n / max) * 100}%"></i></div><b>${n}</b></div>`).join('');

  const list = visible();
  $('#board').innerHTML = COLS.map(([k, label]) => {
    const col = list.filter(o => o.status === k);
    return `<div class="col col-${k}"><h3>${label}<span>${col.length}</span></h3>
      ${col.length ? col.map(o => ticket(o, flash.includes(o.id))).join('') : `<p class="empty">${k === 'new' ? emptyNew() : 'ما فيش طلبات هنا'}</p>`}
    </div>`;
  }).join('');
}
function emptyNew() {
  return orders.length ? 'ما فيش طلبات جديدة' : 'لسه ما وصل طلب. اطلب من <a href="index.html">المتجر</a> وهيظهر هنا على طول.';
}
function ticket(o, isNew) {
  const items = o.items.map(i => `${i.qty}× ${esc(i.name)}`).join('، ');
  return `<article class="ticket${isNew ? ' flash' : ''}">
    <header><b dir="ltr">${esc(o.id)}</b><em class="pay-${esc(o.payment)}">${PAY[o.payment] || esc(o.payment)}</em></header>
    <p class="cust">${esc(o.customer.name)} · <span dir="ltr">${esc(o.customer.phone)}</span></p>
    <p class="items">${items}</p>
    <p class="when">${o.method === 'pickup' ? 'استلام' : 'توصيل · ' + esc(o.district)} · ${esc(o.date)} · ${esc(o.slot)}</p>
    <footer><button class="ghost" data-view="${esc(o.id)}">التفاصيل</button>${NEXT[o.status] ? `<button class="go" data-next="${esc(o.id)}">${NEXT_LABEL[o.status]}</button>` : ''}</footer>
  </article>`;
}

document.addEventListener('click', async e => {
  const n = e.target.closest('[data-next]');
  if (n) {
    const o = orders.find(x => x.id === n.dataset.next);
    n.disabled = true;
    await API.updateOrder(o.id, { status: NEXT[o.status] });
    if (!API.useFb) { o.status = NEXT[o.status]; render([]); }
  }
  const v = e.target.closest('[data-view]');
  if (v) openOrder(orders.find(x => x.id === v.dataset.view));
});

/* ---------- order details ---------- */
function openOrder(o) {
  const opt = i => Object.entries(i.opts || {}).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(' · ');
  $('#omBody').innerHTML = `
    <h2 id="omTitle">طلب <span dir="ltr">${esc(o.id)}</span></h2>
    <p class="sub">${new Date(o.createdAt).toLocaleString('ar-SA', { timeZone: 'Asia/Riyadh' })}</p>
    <dl class="facts">
      <div><dt>العميل</dt><dd>${esc(o.customer.name)}</dd></div>
      <div><dt>الجوال</dt><dd dir="ltr">${esc(o.customer.phone)}</dd></div>
      <div><dt>الاستلام</dt><dd>${o.method === 'pickup' ? 'من المحل' : 'توصيل، ' + esc(o.district) + (o.address ? '، ' + esc(o.address) : '')}</dd></div>
      <div><dt>الموعد</dt><dd>${esc(o.date)} · ${esc(o.slot)}</dd></div>
    </dl>
    <ul class="olines">${o.items.map(i => `<li><b>${i.qty}× ${esc(i.name)}</b><small>${opt(i)}</small><span>${i.price ? sar(i.price * i.qty) : 'يتسعّر بعد المراجعة'}</span>${i.ref ? (/^data:image\/(jpeg|png|webp|gif)/.test(i.ref) ? `<img src="${i.ref}" alt="صورة التصميم اللي العميل رفعها">` : `<a href="${i.ref}" download="design">نزّل صورة التصميم</a>`) : ''}</li>`).join('')}</ul>
    ${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}
    <p class="total"><span>الإجمالي</span><b>${sar(o.total)}</b></p>
    <div class="row">
      <a class="btn" href="https://wa.me/966${esc(o.customer.phone.replace(/^0/, ''))}" target="_blank" rel="noopener">كلّم العميل واتساب</a>
      ${o.payment !== 'paid' ? `<button class="btn line" data-paid="${esc(o.id)}">علّمه مدفوع</button>` : ''}
    </div>`;
  $('#orderModal').hidden = false;
  $('#omClose').focus();
  const p = $('[data-paid]');
  if (p) p.addEventListener('click', async () => {
    await API.updateOrder(o.id, { payment: 'paid' });
    if (!API.useFb) { o.payment = 'paid'; render([]); }
    $('#orderModal').hidden = true; toast('اتعلّم الطلب مدفوع');
  });
}
$('#omClose').addEventListener('click', () => { $('#orderModal').hidden = true; });
$('#orderModal').addEventListener('click', e => { if (e.target.id === 'orderModal') e.target.hidden = true; });
addEventListener('keydown', e => { if (e.key === 'Escape') $('#orderModal').hidden = true; });

/* ---------- products ---------- */
function renderProducts() {
  const sold = id => orders.reduce((s, o) => s + o.items.filter(i => i.id === id).reduce((a, i) => a + i.qty, 0), 0);
  $('#prodRows').innerHTML = PRODUCTS.map(p => {
    const off = catalog.soldOut.includes(p.id);
    return `<tr>
      <td data-l="المنتج"><div class="pcell"><img src="${p.img}" alt="" width="48" height="48"><span>${esc(p.name)}<small>${esc(p.size)}</small></span></div></td>
      <td data-l="السعر"><input class="price-in" type="number" min="1" step="1" inputmode="numeric" value="${Number(catalog.prices[p.id]) || p.price}" data-price="${p.id}" aria-label="سعر ${esc(p.name)}"></td>
      <td data-l="الحالة"><label class="switch"><input type="checkbox" data-stock="${p.id}"${off ? '' : ' checked'}><span></span><em>${off ? 'نفدت' : 'متوفر'}</em></label></td>
      <td data-l="اتباع منه">${sold(p.id)}</td>
    </tr>`;
  }).join('');
}
$('#prodRows').addEventListener('change', async e => {
  const s = e.target.dataset.stock, pr = e.target.dataset.price;
  if (s) {
    catalog.soldOut = e.target.checked ? catalog.soldOut.filter(x => x !== s) : [...new Set([...catalog.soldOut, s])];
    e.target.parentElement.querySelector('em').textContent = e.target.checked ? 'متوفر' : 'نفدت';
  }
  if (pr) {
    const v = Math.round(Number(e.target.value));
    if (!(v > 0)) { e.target.value = PRODUCTS.find(p => p.id === pr).price; toast('اكتب سعر صحيح'); return; }
    catalog.prices[pr] = v;
  }
  await API.saveCatalog(catalog);
  toast('اتحفظ، والمتجر اتحدّث');
});

/* ---------- toast ---------- */
let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }

/* ---------- boot (after all declarations) ---------- */
API.onAuth(ok => {
  $('#gate').hidden = ok; $('#app').hidden = !ok;
  if (ok) start();
});
}
