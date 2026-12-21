// Product data taken from Rabbit Hole's current store (prices in SAR, as listed Dec 2026).
const SHOP = {
  name: 'Rabbit Hole',
  nameAr: 'رابيت هول',
  tagline: 'Cakes and Celebrations',
  whatsapp: '966537775020',
  corporate: 'https://wa.me/message/PXYHTWSCPK3PA1',
  appStore: 'https://apps.apple.com/in/app/rabbithole-cakes/id6471412385',
  googlePlay: 'https://play.google.com/store/apps/details?id=com.si.rabbitholesa.client',
  newYear: '2027-01-01T00:00:00+03:00'
};

const FILLINGS = ['شوكوليت', 'فراولة', 'بلاكبيري', 'كراميل'];

const PRODUCTS = [
  {
    id: 'clock-cake', name: 'كيكة ساعة النيو يير', size: '5 انش', price: 149, img: 'assets/img/clock-cake.webp',
    group: 'ny', badge: 'الأكثر مبيعاً',
    desc: 'كيكة مستوحاة من ساعة العد التنازلي، بعقرب ساعة يتحرك بإيدك عشان تعيش لحظة دخول 2027 بنفسك.',
    notes: ['متوفرة بلونين', 'كتابة على قاعدة الكيكة حتى ٣ كلمات', 'كرت منفصل لرسالة حتى ١٠ كلمات'],
    colors: ['أبيض', 'عنابي']
  },
  { id: 'new-chapter', name: 'نيو تشابتر كيك', size: '5 انش', price: 119, img: 'assets/img/new-chapter.webp', group: 'ny',
    desc: 'نص يودّع 2026 ونص يرحب بـ 2027، بكريمة بيضا وحمرا.' },
  { id: 'hny-cake', name: 'كيكة هابي نيو يير', size: '5 انش', price: 99, img: 'assets/img/hny-cake.webp', group: 'ny',
    desc: 'رسمة يدوية بسيطة على كيكة بيضا، لجمعة آخر السنة.' },
  { id: 'cookie-countdown', name: 'كوكيز العد التنازلي', size: 'صغير', price: 10, img: 'assets/img/cookie-countdown.webp', group: 'ny',
    desc: 'كوكيز بشكل ساعة عقاربها على ١٢ بالضبط.' },
  { id: 'cookie-party', name: 'كوكيز الاحتفال', size: 'صغير', price: 10, img: 'assets/img/cookie-party.webp', group: 'ny',
    desc: 'قبعات حفلة وزينة ملوّنة بالآيسنج.' },
  { id: 'cookie-2027', name: 'كوكيز 2027', size: 'صغير', price: 10, img: 'assets/img/cookie-2027.webp', group: 'ny',
    desc: 'أرقام السنة الجديدة في أربع مربعات ملوّنة.' },
  {
    id: 'numbers-cake', name: 'كيكة الأرقام', size: '5 انش', price: 149, img: 'assets/img/numbers-cake.webp', group: 'daily',
    desc: 'طبقتين مغلّفة بعجينة السكر الوردية ومزيّنة بالأرقام اللي تختارها، مع رقمين باللون الذهبي.',
    notes: ['تكفي ٥ أشخاص', 'كتابة على الكيكة حتى ٣ كلمات أو على كرت'], fillings: true
  },
  {
    id: 'lamp-cake', name: 'كيكة الأبجورة', size: '5 انش', price: 99, img: 'assets/img/lamp-cake.webp', group: 'daily',
    desc: 'كيكة على شكل أبجورة، والكتابة على الأباجورة نفسها.',
    notes: ['تكفي ٣ أشخاص', 'كتابة على الأبجورة حتى ١٠ كلمات'], fillings: true
  },
  {
    id: 'berry-cake', name: 'كيكة توت العيد', size: '6', price: 199, img: 'assets/img/berry-cake.webp', group: 'daily',
    desc: 'مغطّاة بالكريمة ومزيّنة بحبات التوت الطازج.',
    notes: ['كتابة على البورد حتى ٣ كلمات'], fillings: true
  }
];

const ADDONS = [
  { id: 'card', name: 'كارد', price: 15, icon: 'card' },
  { id: 'candles', name: 'شموع', price: 15, icon: 'candles' },
  { id: 'sash', name: 'وشاح وقبعة', price: 15, icon: 'hat' },
  { id: 'balloon', name: 'بالون هيليوم', price: 15, icon: 'balloon' }
];

const OCCASIONS = ['عيد ميلاد', 'تخرّج', 'زواج', 'مولود جديد', 'نجاح', 'للشركات'];

const STORE_KEYS = { cart: 'rh_cart', orders: 'rh_orders', stock: 'rh_soldout', prices: 'rh_prices' };

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};

let CATALOG = { soldOut: [], prices: {} };
function priceOf(p) { return Number(CATALOG.prices[p.id]) || p.price; }
function isSoldOut(id) { return CATALOG.soldOut.includes(id); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function sar(n) { return n.toLocaleString('ar-SA') + ' ر.س'; }
