import { defineStore } from 'pinia'
import { ref } from 'vue'
import i18n, { type SupportedLocale } from '../i18n'

export const useLanguageStore = defineStore('language', () => {
  const initialLocale = (localStorage.getItem('app-locale') as SupportedLocale) || 'km'
  const currentLocale = ref<SupportedLocale>(initialLocale)

  // Ensure vue-i18n instance is synced at store creation
  if ((i18n.global.locale as any).value !== initialLocale) {
    (i18n.global.locale as any).value = initialLocale
  }

  function setLocale(locale: SupportedLocale) {
    currentLocale.value = locale
    localStorage.setItem('app-locale', locale)
    ;(i18n.global.locale as any).value = locale
  }

  function toggleLocale() {
    const next: SupportedLocale = currentLocale.value === 'en' ? 'km' : 'en'
    setLocale(next)
  }

  const isKhmer = () => currentLocale.value === 'km'
  const isEnglish = () => currentLocale.value === 'en'

  return {
    currentLocale,
    setLocale,
    toggleLocale,
    isKhmer,
    isEnglish,
  }
})
