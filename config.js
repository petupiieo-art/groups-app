/* config.js — القيم العامة بس (مش أسرار). */
window.CONFIG = {
  // نفس عميل Google اللي ميعاد بيستخدمه. الأوريجن petupiieo-art.github.io مسموح عنده،
  // فشغّال على أي مجلد تحت نفس الدومين.
  GOOGLE_CLIENT_ID: '15504594179-l0qc1c9o7k0gl2p3ksmq94ejdhjkhnbi.apps.googleusercontent.com',

  // لسه فاضي: طبقة التخزين بتتحدد (شيت/سوبابيز). لحد ما تتوصل، البرنامج بيشتغل
  // على البيانات التجريبية اللي في المتصفح، ومكتوب فوق إنها تجريبية.
  API_URL: '',

  APP_NAME: 'برنامج المجموعات',
  APP_PAGE: 'app.html',
  SIGNIN_PAGE: 'index.html',
  MODE: 'demo' // demo | live — بيتحدد لوحده من وجود API_URL
};
