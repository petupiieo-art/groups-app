/* config.js — القيم العامة بس (مش أسرار). */
window.CONFIG = {
  // نفس عميل Google اللي ميعاد بيستخدمه. الأوريجن petupiieo-art.github.io مسموح عنده،
  // فشغّال على أي مجلد تحت نفس الدومين.
  GOOGLE_CLIENT_ID: '15504594179-l0qc1c9o7k0gl2p3ksmq94ejdhjkhnbi.apps.googleusercontent.com',

  // لسه فاضي: طبقة التخزين بتتحدد (شيت/سوبابيز). لحد ما تتوصل، البرنامج بيشتغل
  // على البيانات التجريبية اللي في المتصفح، ومكتوب فوق إنها تجريبية.
  API_URL: '',

  // سوبابيز: عنوان المشروع ومفتاح anon (مفتاح عام، بيتحط في الصفحة عادي — الحماية في RLS)
  SUPABASE_URL: 'https://mhgumnjoyvdcjiziislc.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_MZCZtU9hGmk7gail4iMFNQ_LfT1ch3z',

  APP_NAME: 'برنامج المجموعات',
  APP_PAGE: 'app.html',
  SIGNIN_PAGE: 'index.html',
  MODE: 'live' // demo | live — بيتحدد لوحده من وجود API_URL
};
