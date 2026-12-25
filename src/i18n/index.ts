import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { AppLang } from '@/types/database';
import frCommon from './locales/fr/common.json';
import arCommon from './locales/ar/common.json';
import frAuth from './locales/fr/auth.json';
import arAuth from './locales/ar/auth.json';
import frCalendar from './locales/fr/calendar.json';
import arCalendar from './locales/ar/calendar.json';
import frBookings from './locales/fr/bookings.json';
import arBookings from './locales/ar/bookings.json';
import frPayments from './locales/fr/payments.json';
import arPayments from './locales/ar/payments.json';
import frPrint from './locales/fr/print.json';
import arPrint from './locales/ar/print.json';
import frClients from './locales/fr/clients.json';
import arClients from './locales/ar/clients.json';
import frHalls from './locales/fr/halls.json';
import arHalls from './locales/ar/halls.json';
import frSettings from './locales/fr/settings.json';
import arSettings from './locales/ar/settings.json';
import frExpenses from './locales/fr/expenses.json';
import arExpenses from './locales/ar/expenses.json';
import frDashboard from './locales/fr/dashboard.json';
import arDashboard from './locales/ar/dashboard.json';

export const LANG_STORAGE_KEY = 'dar_el_fete_lang';

export function getInitialLanguage(): AppLang {
  if (typeof window === 'undefined') return 'fr';
  const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
  return stored === 'ar' ? 'ar' : 'fr';
}

export function applyDocumentLanguage(lang: AppLang): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  window.localStorage.setItem(LANG_STORAGE_KEY, lang);
}

const initialLang = getInitialLanguage();

void i18n.use(initReactI18next).init({
  resources: {
    fr: {
      common: frCommon,
      auth: frAuth,
      calendar: frCalendar,
      bookings: frBookings,
      payments: frPayments,
      print: frPrint,
      clients: frClients,
      halls: frHalls,
      settings: frSettings,
      expenses: frExpenses,
      dashboard: frDashboard,
    },
    ar: {
      common: arCommon,
      auth: arAuth,
      calendar: arCalendar,
      bookings: arBookings,
      payments: arPayments,
      print: arPrint,
      clients: arClients,
      halls: arHalls,
      settings: arSettings,
      expenses: arExpenses,
      dashboard: arDashboard,
    },
  },
  lng: initialLang,
  fallbackLng: 'fr',
  defaultNS: 'common',
  interpolation: {
    escapeValue: false, // React already escapes rendered values
  },
});

applyDocumentLanguage(initialLang);

i18n.on('languageChanged', (lng) => {
  applyDocumentLanguage(lng === 'ar' ? 'ar' : 'fr');
});

export default i18n;
