import { createI18n } from 'vue-i18n'
import en from './locales/en'
import km from './locales/km'

// Retrieve saved language from localStorage, default to 'km' (Khmer)
const savedLocale = localStorage.getItem( 'app-locale' ) || 'km'

const i18n = createI18n( {
  legacy: false,           // Use Composition API mode
  locale: savedLocale,
  fallbackLocale: 'en',
  messages: {
    en,
    km,
  },
} )

export default i18n
export type SupportedLocale = 'en' | 'km'
