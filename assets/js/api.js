// Data layer: one interface, two back ends.
// local    -> localStorage (+ storage events, so an open dashboard tab updates live)
// firebase -> Firestore + Firebase Auth for the dashboard (filled in config.js)
const API = (() => {
  const useFb = !!(CONFIG.firebase && CONFIG.firebase.apiKey);
  let db = null, auth = null;
  const FB_VER = '10.12.2';

  function loadScript(src) {
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = () => fail(new Error('load ' + src));
      document.head.appendChild(s);
    });
  }

  async function init() {
    if (!useFb || db) return;
    const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
    await loadScript(base + 'firebase-app-compat.js');
    await loadScript(base + 'firebase-firestore-compat.js');
    await loadScript(base + 'firebase-auth-compat.js');
    firebase.initializeApp(CONFIG.firebase);
    db = firebase.firestore();
    auth = firebase.auth();
  }

  function newId() {
    const t = Date.now().toString(36).slice(-4).toUpperCase();
    const r = Math.floor(Math.random() * 900 + 100);
    return 'RH-' + t + r;
  }

  // ---- orders ----
  async function placeOrder(order) {
    order.id = newId();
    order.createdAt = new Date().toISOString();
    order.status = 'new';
    const u = currentUser(); order.uid = u ? u.uid : '';
    order.payment = CONFIG.payment.publishableKey ? 'pending' : 'awaiting';
    if (useFb) {
      await init();
      await db.collection('orders').doc(order.id).set(order);
    } else {
      const all = store.get(STORE_KEYS.orders, []);
      all.unshift(order);
      store.set(STORE_KEYS.orders, all);
    }
    return order;
  }

  function watchOrders(cb) {
    if (useFb) {
      init().then(() => db.collection('orders').orderBy('createdAt', 'desc').limit(200)
        .onSnapshot(s => cb(s.docs.map(d => d.data()))));
      return;
    }
    const emit = () => cb(store.get(STORE_KEYS.orders, []));
    emit();
    addEventListener('storage', e => { if (e.key === STORE_KEYS.orders) emit(); });
  }

  async function updateOrder(id, patch) {
    if (useFb) { await init(); return db.collection('orders').doc(id).update(patch); }
    const all = store.get(STORE_KEYS.orders, []);
    const o = all.find(x => x.id === id);
    if (o) Object.assign(o, patch);
    store.set(STORE_KEYS.orders, all);
  }

  // ---- catalog settings (sold out + price edits) ----
  async function getCatalog() {
    if (useFb) {
      await init();
      const d = await db.collection('settings').doc('catalog').get();
      return d.exists ? d.data() : { soldOut: [], prices: {} };
    }
    return { soldOut: store.get(STORE_KEYS.stock, []), prices: store.get(STORE_KEYS.prices, {}) };
  }

  async function saveCatalog(cat) {
    if (useFb) { await init(); return db.collection('settings').doc('catalog').set(cat); }
    store.set(STORE_KEYS.stock, cat.soldOut);
    store.set(STORE_KEYS.prices, cat.prices);
  }

  // ---- dashboard sign-in (Firebase mode only) ----
  async function signIn(email, pass) { await init(); return auth.signInWithEmailAndPassword(email, pass); }
  // Staff accounts are email/password users listed in the admins collection (see firestore.rules).
  function onAuth(cb) { if (!useFb) return cb(true); init().then(() => auth.onAuthStateChanged(u => cb(!!(u && u.email)))); }
  function signOut() { if (useFb && auth) auth.signOut(); }

  // ---- customers: sign in with phone number + SMS code ----
  // Firebase mode sends a real SMS (Firebase Phone Auth, invisible reCAPTCHA).
  // Local mode is a preview: no SMS leaves the page and the code is the demo code below.
  const DEMO_CODE = '123456';
  let confirmation = null, verifier = null, localPhone = '';
  const intl = p => '+966' + p.replace(/^0/, '');

  async function sendCode(phone, buttonEl) {
    if (!useFb) { localPhone = phone; return { demo: true, code: DEMO_CODE }; }
    await init();
    if (verifier) { try { verifier.clear(); } catch (e) { /* already gone */ } }
    verifier = new firebase.auth.RecaptchaVerifier(buttonEl, { size: 'invisible' });
    auth.languageCode = 'ar';
    confirmation = await auth.signInWithPhoneNumber(intl(phone), verifier);
    return { demo: false };
  }

  async function verifyCode(code) {
    if (!useFb) {
      if (code !== DEMO_CODE) throw new Error('bad-code');
      const u = { uid: 'local-' + localPhone, phone: localPhone, name: (store.get('rh_user', {}) || {}).name || '' };
      store.set('rh_user', u); emitUser(); return u;
    }
    const cred = await confirmation.confirm(code);
    return cred.user;
  }

  const userCbs = [];
  function toUser(fu) { return fu ? { uid: fu.uid, phone: (fu.phoneNumber || '').replace('+966', '0'), name: fu.displayName || '' } : null; }
  function emitUser() { const u = currentUser(); userCbs.forEach(cb => cb(u)); }
  function currentUser() { return useFb ? toUser(auth && auth.currentUser) : store.get('rh_user', null); }
  function onUser(cb) {
    userCbs.push(cb);
    if (useFb) init().then(() => auth.onAuthStateChanged(() => emitUser()));
    else cb(currentUser());
  }
  async function setName(name) {
    if (useFb) { await auth.currentUser.updateProfile({ displayName: name }); }
    else { const u = currentUser(); if (u) { u.name = name; store.set('rh_user', u); } }
    emitUser();
  }
  async function logout() { if (useFb) await auth.signOut(); else store.set('rh_user', null); emitUser(); }

  async function myOrders() {
    const u = currentUser(); if (!u) return [];
    if (useFb) {
      const s = await db.collection('orders').where('uid', '==', u.uid).orderBy('createdAt', 'desc').limit(20).get();
      return s.docs.map(d => d.data());
    }
    return store.get(STORE_KEYS.orders, []).filter(o => o.uid === u.uid);
  }

  return { useFb, DEMO_CODE, sendCode, verifyCode, onUser, currentUser, setName, logout, myOrders, init, placeOrder, watchOrders, updateOrder, getCatalog, saveCatalog, signIn, onAuth, signOut };
})();
