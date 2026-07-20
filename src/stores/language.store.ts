import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { SupportedLocale } from '../i18n'

export const useLanguageStore = defineStore( 'language', () =>
{
  const currentLocale = ref<SupportedLocale>(
    ( localStorage.getItem( 'app-locale' ) as SupportedLocale ) || 'km'
  )

  function setLocale ( locale: SupportedLocale )
  {
    currentLocale.value = locale
    localStorage.setItem( 'app-locale', locale )
  }

  function toggleLocale ()
  {
    const next: SupportedLocale = currentLocale.value === 'en' ? 'km' : 'en'
    setLocale( next )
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
} )
