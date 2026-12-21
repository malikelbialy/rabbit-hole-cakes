// ===== Rabbit Hole site settings =====
// The site runs fully without editing this file (orders are kept in this browser).
// Before going live, fill the three blocks below.
const CONFIG = {
  // 1) Domain: the address the shop will live on, e.g. 'https://rabbithole.sa'
  siteUrl: '',

  // 2) Orders database (Firebase). Paste the web app config from
  //    Firebase console > Project settings > Your apps. Leave apiKey empty to keep local mode.
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: ''
  },

  // 3) Payments. Provider keys go here (publishable key only, never the secret key).
  //    While publishableKey is empty, checkout shows the methods as "coming soon"
  //    and orders are saved as awaiting payment.
  payment: {
    provider: 'moyasar',
    publishableKey: '',
    methods: ['mada', 'applepay', 'creditcard'],
    callbackPath: '/?paid=1'
  },

  // Delivery slots shown at checkout (Riyadh time)
  slots: ['12:00 - 3:00 م', '3:00 - 6:00 م', '6:00 - 9:00 م', '9:00 - 12:00 م'],
  deliveryFee: 0 // set the real fee, 0 hides it
};
