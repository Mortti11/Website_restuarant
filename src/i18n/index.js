import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import fi from './fi.json'
import en from './en.json'

// Restore persisted language choice (falls back to 'fi')
const saved =
  typeof localStorage !== 'undefined' ? localStorage.getItem('lang') : null

function syncStaticContent() {
  if (typeof document === 'undefined') return

  document.documentElement.lang = i18n.language

  const skipLink = document.querySelector('.skipLink')
  if (skipLink) {
    skipLink.textContent = i18n.t('nav.skipToContent')
  }
}

i18n.use(initReactI18next).init({
  resources: {
    fi: { translation: fi },
    en: { translation: en },
  },
  lng: saved || 'fi',
  fallbackLng: 'fi',
  interpolation: {
    // React already escapes values — no need for i18next to escape too
    escapeValue: false,
  },
})

if (typeof document !== 'undefined') {
  syncStaticContent()
  i18n.on('languageChanged', syncStaticContent)
}

export default i18n
