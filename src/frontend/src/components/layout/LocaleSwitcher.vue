<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from 'vue';
import { useI18n, LOCALE_NAMES, SUPPORTED_LOCALES, type SupportedLocale } from '../../i18n';
import { trackEvent } from '../../lib/analytics';

// UI locale the server rendered this island in (Header.astro passes the page's).
const props = defineProps<{ pageLocale?: SupportedLocale }>();
const { locale, setLocale } = useI18n(props.pageLocale);

const isOpen = ref(false);

const currentLocaleName = computed(() => LOCALE_NAMES[locale.value]);

// Get browser language preferences and sort supported locales accordingly
// Browser languages at top, in their preference order, then remaining languages
const sortedLocales = computed(() => {
  const browserLangs = typeof navigator !== 'undefined'
    ? (navigator.languages || [navigator.language]).map(l => {
        const code = l.toLowerCase().split('-')[0];
        return code === 'cz' ? 'cs' : code; // normalize cz -> cs
      })
    : [];

  // Separate browser-preferred and other locales
  const preferred: SupportedLocale[] = [];
  const others: SupportedLocale[] = [];

  for (const loc of SUPPORTED_LOCALES) {
    if (browserLangs.includes(loc)) {
      preferred.push(loc);
    } else {
      others.push(loc);
    }
  }

  // Sort preferred by their position in browser preferences
  preferred.sort((a, b) => browserLangs.indexOf(a) - browserLangs.indexOf(b));

  return [...preferred, ...others];
});

// Check if a locale is a browser-preferred language
function isBrowserPreferred(loc: SupportedLocale): boolean {
  const browserLangs = typeof navigator !== 'undefined'
    ? (navigator.languages || [navigator.language]).map(l => {
        const code = l.toLowerCase().split('-')[0];
        return code === 'cz' ? 'cs' : code;
      })
    : [];
  return browserLangs.includes(loc);
}

function selectLocale(newLocale: SupportedLocale) {
  trackEvent('locale_switch', { from: locale.value, to: newLocale });
  setLocale(newLocale);
  isOpen.value = false;

  const path = window.location.pathname;

  // Diary content pages: /cz/..., /original/..., /en/..., /uk/..., /fr/..., /es/...
  // The locale switcher only changes the UI language, NOT the content language.
  // Content language switching is handled by the ContentLanguageSwitcher component.
  // Just reload with the new UI locale (already saved by setLocale above).
  const diaryMatch = path.match(/^\/(cz|original|en|uk|fr|es)(\/.*)?$/);
  if (diaryMatch) {
    window.location.reload();
    return;
  }

  // Static locale-parameterized pages
  const homeMatch = path.match(/^\/home\/(cs|en|fr|uk|es)\/?$/);
  const aboutMatch = path.match(/^\/(cs|en|fr|uk|es)\/about\/?$/);
  const marieMatch = path.match(/^\/(cs|en|fr|uk|es)\/marie\/?$/);
  const privacyMatch = path.match(/^\/(cs|en|fr|uk|es)\/privacy\/?$/);

  if (homeMatch) {
    window.location.href = `/home/${newLocale}/`;
  } else if (aboutMatch) {
    window.location.href = `/${newLocale}/about/`;
  } else if (marieMatch) {
    window.location.href = `/${newLocale}/marie/`;
  } else if (privacyMatch) {
    window.location.href = `/${newLocale}/privacy/`;
  } else {
    // For other pages, reload to apply client-side locale change
    window.location.reload();
  }
}

function toggleDropdown() {
  isOpen.value = !isOpen.value;
}

// A11y (WS-C/C4): APG listbox keyboard — roving focus over the option buttons,
// Escape returns focus to the trigger. Options are real <button>s, so moving
// DOM focus is the whole implementation.
const toggleEl = ref<HTMLElement | null>(null);
const listEl = ref<HTMLElement | null>(null);

function optionButtons(): HTMLElement[] {
  return listEl.value ? Array.from(listEl.value.querySelectorAll<HTMLElement>('.locale-option')) : [];
}

watch(isOpen, async open => {
  if (!open) return;
  await nextTick();
  const opts = optionButtons();
  (opts.find(o => o.classList.contains('active')) ?? opts[0])?.focus();
});

function onListKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.preventDefault();
    closeDropdown();
    toggleEl.value?.focus();
    return;
  }
  const opts = optionButtons();
  if (opts.length === 0) return;
  const idx = opts.indexOf(document.activeElement as HTMLElement);
  let next = -1;
  if (e.key === 'ArrowDown') next = Math.min(idx + 1, opts.length - 1);
  else if (e.key === 'ArrowUp') next = Math.max(idx - 1, 0);
  else if (e.key === 'Home') next = 0;
  else if (e.key === 'End') next = opts.length - 1;
  else if (e.key === 'Tab') { closeDropdown(); return; }
  else return;
  e.preventDefault();
  opts[next]?.focus();
}

function closeDropdown() {
  isOpen.value = false;
}

// Close on click outside
const handleClickOutside = (e: MouseEvent) => {
  const target = e.target as HTMLElement;
  if (!target.closest('.locale-switcher')) {
    closeDropdown();
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<template>
  <div class="locale-switcher">
    <button
      ref="toggleEl"
      @click="toggleDropdown"
      class="locale-toggle"
      :aria-expanded="isOpen"
      aria-haspopup="listbox"
      aria-controls="locale-listbox"
    >
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span class="locale-label">{{ locale.toUpperCase() }}</span>
      <svg class="w-3 h-3 chevron" :class="{ 'rotate-180': isOpen }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    <Transition name="dropdown">
      <div v-if="isOpen" ref="listEl" id="locale-listbox" class="locale-dropdown" role="listbox" @keydown="onListKeydown">
        <button
          v-for="loc in sortedLocales"
          :key="loc"
          @click="selectLocale(loc)"
          class="locale-option"
          :class="{ active: loc === locale, preferred: isBrowserPreferred(loc) }"
          role="option"
          :aria-selected="loc === locale"
        >
          <span class="locale-code">{{ loc.toUpperCase() }}</span>
          <span class="locale-name">{{ LOCALE_NAMES[loc] }}</span>
          <svg v-if="isBrowserPreferred(loc) && loc !== locale" class="w-3 h-3 browser-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Browser language">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
          </svg>
          <svg v-if="loc === locale" class="w-4 h-4 check" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.locale-switcher {
  position: relative;
}

.locale-toggle {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.5rem;
  font-size: 0.875rem;
  color: var(--text-secondary, #4A3728);
  background: transparent;
  border: 1px solid var(--border-color, rgba(44, 24, 16, 0.15));
  border-radius: 0.375rem;
  cursor: pointer;
  transition: all 0.2s;
}

.locale-toggle:hover {
  background: var(--bg-primary, #FFF8F0);
  border-color: var(--color-accent, #9A4707);
}

[data-theme="dark"] .locale-toggle {
  color: var(--text-secondary);
  border-color: color-mix(in srgb, var(--text-primary) 15%, transparent);
}

[data-theme="dark"] .locale-toggle:hover {
  background: var(--bg-secondary);
}

.locale-label {
  font-weight: 500;
  min-width: 1.5rem;
}

.chevron {
  transition: transform 0.2s;
}

.locale-dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 0.25rem;
  min-width: 11rem;
  background: var(--bg-primary, #FFF8F0);
  border: 1px solid var(--border-color, rgba(44, 24, 16, 0.15));
  border-radius: 0.5rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  z-index: 100;
}

[data-theme="dark"] .locale-dropdown {
  background: var(--bg-primary);
  border-color: color-mix(in srgb, var(--text-primary) 15%, transparent);
}

.locale-option {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  color: var(--text-primary, #2C1810);
  background: transparent;
  border: none;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s;
}

.locale-option:hover {
  background: var(--bg-secondary, #F5E6D3);
}

.locale-option.active {
  color: var(--color-accent, #9A4707);
}

[data-theme="dark"] .locale-option {
  color: var(--text-primary);
}

[data-theme="dark"] .locale-option:hover {
  background: var(--bg-secondary);
}

.locale-code {
  font-weight: 600;
  min-width: 1.5rem;
}

.locale-name {
  flex: 1;
  color: var(--text-secondary, #4A3728);
}

[data-theme="dark"] .locale-name {
  color: var(--text-secondary);
}

.check {
  color: var(--color-accent, #9A4707);
}

.browser-icon {
  color: var(--text-muted, #8B7355);
  opacity: 0.7;
}

.locale-option.preferred {
  border-left: 2px solid var(--color-accent, #9A4707);
  padding-left: calc(0.75rem - 2px);
}

/* Transitions */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.15s, transform 0.15s;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* Touch screens: finger-sized toggle and options */
@media (pointer: coarse) {
  .locale-toggle {
    min-height: var(--touch-target);
    min-width: var(--touch-target);
    justify-content: center;
  }

  .locale-option {
    min-height: var(--touch-target);
  }
}
</style>
