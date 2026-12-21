<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLanguageStore } from '../stores/language.store'
import type { SupportedLocale } from '../i18n'
import { Globe, X } from 'lucide-vue-next';

const { t, locale } = useI18n()
const languageStore = useLanguageStore()

const languages: { code: SupportedLocale; label: string; flag: string; native: string }[] = [
  { code: 'en', label: 'English', flag: '🇺🇸', native: 'English' },
  { code: 'km', label: 'Khmer', flag: '🇰🇭', native: 'ខ្មែរ' },
]

function selectLanguage(code: SupportedLocale) {
  languageStore.setLocale(code)
  locale.value = code
  emit('close')
}

const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <Teleport to="body">
    <div class="lang-overlay" @click.self="emit('close')">
      <div class="lang-modal">
        <!-- Header -->
        <div class="lang-header">
          <div class="lang-header-icon">
            <Globe aria-hidden="true" class="w-6 h-6" />
          </div>
          <div>
            <h3 class="lang-title">{{ t('language.title') }}</h3>
            <p class="lang-subtitle">{{ t('language.current') }}: <strong>{{languages.find(l => l.code ===
              languageStore.currentLocale)?.native }}</strong></p>
          </div>
          <button aria-label="Close language selector" class="lang-close-btn" @click="emit('close')">
            <X class="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        <!-- Language Options -->
        <div class="lang-options">
          <button type="button" v-for="lang in languages" :key="lang.code" aria-label="select language" class="lang-option"
            :class="{ 'lang-option--active': languageStore.currentLocale === lang.code }"
            @click="selectLanguage(lang.code)">
            <span class="lang-flag">{{ lang.flag }}</span>
            <div class="lang-info">
              <span class="lang-name">{{ lang.native }}</span>
              <span class="lang-sub">{{ lang.label }}</span>
            </div>
            <span v-if="languageStore.currentLocale === lang.code" class="lang-check">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </span>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.lang-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  animation: overlayIn 0.25s ease;
}

@keyframes overlayIn {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

.lang-modal {
  width: 100%;
  max-width: 480px;
  background: #fff;
  border-radius: 8px 8px 0 0;
  padding: 24px 20px 36px;
  animation: slideUp 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes slideUp {
  from {
    transform: translateY(100%);
    opacity: 0;
  }

  to {
    transform: translateY(0);
    opacity: 1;
  }
}

/* Header */
.lang-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 22px;
}

.lang-header-icon {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  background: linear-gradient(135deg, #32b624);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.lang-header-icon svg {
  width: 22px;
  height: 22px;
}

.lang-title {
  font-size: 17px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 2px 0;
}

.lang-subtitle {
  font-size: 12px;
  color: #64748b;
  margin: 0;
}

.lang-close-btn {
  margin-left: auto;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: #f1f5f9;
  color: #64748b;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.2s;
}

.lang-close-btn:hover {
  background: #e2e8f0;
}

.lang-close-btn svg {
  width: 16px;
  height: 16px;
}

/* Options */
.lang-options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.lang-option {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border: 2px solid #e2e8f0;
  border-radius: 14px;
  background: #fff;
  cursor: pointer;
  transition: all 0.2s ease;
  width: 100%;
  text-align: left;
}

.lang-option:hover {
  border-color: #32b624;
  background: #f0fdf4;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(50, 182, 36, 0.12);
}

.lang-option--active {
  border-color: #32b624;
  background: linear-gradient(135deg, #f0fdf4, #ecfdf5);
  box-shadow: 0 4px 16px rgba(50, 182, 36, 0.18);
}

.lang-flag {
  font-size: 30px;
  line-height: 1;
  flex-shrink: 0;
}

.lang-info {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.lang-name {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}

.lang-sub {
  font-size: 12px;
  color: #94a3b8;
  margin-top: 1px;
}

.lang-check {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #32b624;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  animation: popIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes popIn {
  from {
    transform: scale(0);
    opacity: 0;
  }

  to {
    transform: scale(1);
    opacity: 1;
  }
}

.lang-check svg {
  width: 13px;
  height: 13px;
}
</style>
