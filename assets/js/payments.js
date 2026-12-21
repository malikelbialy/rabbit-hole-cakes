// Card / mada / Apple Pay checkout through Moyasar's hosted form.
// Runs only when CONFIG.payment.publishableKey is set; until then checkout saves
// orders as "awaiting payment" and nothing is charged.
// Check the current form version at https://docs.moyasar.com before going live.
const Payments = (() => {
  const VER = '1.14.0';
  const css = `https://cdn.moyasar.com/mpf/${VER}/moyasar.css`;
  const js = `https://cdn.moyasar.com/mpf/${VER}/moyasar.js`;

  function load() {
    if (window.Moyasar) return Promise.resolve();
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = css; document.head.appendChild(l);
    return new Promise((ok, fail) => { const s = document.createElement('script'); s.src = js; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
  }

  async function start(order) {
    await load();
    const host = document.getElementById('payForm');
    host.innerHTML = '<div class="mysr-form"></div>';
    const base = CONFIG.siteUrl || location.origin;
    Moyasar.init({
      element: '.mysr-form',
      amount: Math.round(order.total * 100), // halalas
      currency: 'SAR',
      description: `Rabbit Hole ${order.id}`,
      publishable_api_key: CONFIG.payment.publishableKey,
      callback_url: base + CONFIG.payment.callbackPath + '&order=' + encodeURIComponent(order.id),
      methods: CONFIG.payment.methods,
      metadata: { order_id: order.id },
      apple_pay: { country: 'SA', label: 'Rabbit Hole', validate_merchant_url: 'https://api.moyasar.com/v1/applepay/initiate' }
    });
    host.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // Payment results must be confirmed on a server (Moyasar webhook -> set order.payment = 'paid').
  // The browser redirect alone is never proof of payment.
  return { start };
})();
