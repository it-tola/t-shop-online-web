import { ref, watch, onMounted } from 'vue'

const isDark = ref(false)

export function useTheme() {
  onMounted(() => {
    // Reset document element to ensure user storefront is never forced dark
    document.documentElement.classList.remove('dark')
    document.documentElement.removeAttribute('data-theme')

    const saved = localStorage.getItem('admin_theme')
    isDark.value = saved === 'dark'
  })

  watch(isDark, (val) => {
    localStorage.setItem('admin_theme', val ? 'dark' : 'light')
  })

  function toggle() {
    isDark.value = !isDark.value
  }

  return { isDark, toggle }
}
