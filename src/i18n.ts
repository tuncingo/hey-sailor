import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import tr from './locales/tr.json';
import en from './locales/en.json';
import fr from './locales/fr.json';
import it from './locales/it.json';
import es from './locales/es.json';
import ru from './locales/ru.json';
import { useStore } from './store';

void i18n.use(initReactI18next).init({
  resources: { tr: { translation: tr }, en: { translation: en }, fr: { translation: fr }, it: { translation: it }, es: { translation: es }, ru: { translation: ru } },
  lng: useStore.getState().lang,
  fallbackLng: 'tr',
  interpolation: { escapeValue: false },
  returnObjects: true,
});
i18n.on('languageChanged', (l) => { document.documentElement.lang = l; });
document.documentElement.lang = i18n.language;
export default i18n;
