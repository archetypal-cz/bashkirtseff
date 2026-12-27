<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue';
import { useI18n, type SupportedLocale } from '../../i18n';
import { trackEvent } from '../../lib/analytics';
import { useAuthStore } from '../../stores/auth';
import ReportDialog from './ReportDialog.vue';
import SignInWhy from '../auth/SignInWhy.vue';
import { languageTitle } from '../../lib/language-labels';
import { useStarItem } from '../../composables/useStarItem';

const auth = useAuthStore();

interface GlossaryTag {
  id: string;
  name: string;
  category?: string;
}

const props = defineProps<{
  paragraphId: string;
  htmlContent: string;
  originalHtml?: string;     // French original, pre-rendered and escaped at build time
  languages?: string[];
  translationLang?: string;  // e.g., 'cz'
  glossaryTags?: GlossaryTag[];
  language?: string; // 'cz', 'en', etc. - for glossary link prefix
  contentLang?: string; // HTML lang attribute (e.g., 'fr', 'cs')
  pageLocale?: SupportedLocale; // UI locale the server rendered the page in
}>();

const { t, locale } = useI18n(props.pageLocale);

// ─── Flip state ───────────────────────────────────────────────────────

const isFlipped = ref(false);

// A11y (WS-D/D2): lang attribute for the original face — the paragraph's first
// source language, falling back to the diary's French.
const originalLangAttr = computed(() => props.languages?.[0] || 'fr');

function flip() {
  trackEvent('paragraph_flip', {
    paragraphId: props.paragraphId,
    direction: isFlipped.value ? 'to_translation' : 'to_original',
  });
  isFlipped.value = !isFlipped.value;
}

// ─── Language display ─────────────────────────────────────────────────

// Language names in the reader's UI language ("French" / "francouzština" …).
const originalLanguagesLabel = computed(() =>
  (props.languages?.length ? props.languages : ['fr'])
    .map(code => languageTitle(code, locale.value))
    .join(', ')
);
const translationLanguageLabel = computed(() =>
  languageTitle(props.translationLang || 'cz', locale.value)
);
const flipLabel = computed(() => isFlipped.value
  ? t('paragraph.showTranslation', { lang: translationLanguageLabel.value })
  : t('paragraph.showOriginal', { langs: originalLanguagesLabel.value })
);
// The flip button shows a language code ("FR"); its accessible name must
// contain that visible label (WCAG 2.5.3 Label in Name), so the code leads.
const flipAccessibleName = computed(() => `${flipTargetCode.value} – ${flipLabel.value}`);
// ─── Menu (bottom sheet) state ────────────────────────────────────────

const categoryIcons: Record<string, string> = {
  people: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  places: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z',
  culture: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
  society: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
  languages: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
};

function getCategoryIcon(category?: string): string {
  return categoryIcons[category || ''] || categoryIcons.people;
}

const isMenuOpen = ref(false);
const mounted = ref(false);
const copied = ref(false);
const canShare = ref(false);

// ─── Focus management for the bottom-sheet dialog ─────────────────────
const sheetEl = ref<HTMLElement | null>(null);
// Element that had focus before the sheet opened, so we can restore it.
let lastFocused: HTMLElement | null = null;

function getFocusable(): HTMLElement[] {
  if (!sheetEl.value) return [];
  return Array.from(
    sheetEl.value.querySelectorAll<HTMLElement>(
      'button, a[href], [tabindex]:not([tabindex="-1"])'
    )
  ).filter(el => !el.hasAttribute('disabled'));
}

// Simple Tab trap: keep focus cycling within the sheet.
function onSheetKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.preventDefault();
    closeMenu();
    return;
  }
  if (e.key !== 'Tab') return;
  const focusable = getFocusable();
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement as HTMLElement | null;
  if (e.shiftKey && active === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
}

function toggleMenu() {
  isMenuOpen.value = !isMenuOpen.value;
}

function closeMenu() {
  isMenuOpen.value = false;
}

// On open: remember the trigger, move focus into the sheet.
// On close: restore focus to where it was.
watch(isMenuOpen, async (open) => {
  if (open) {
    lastFocused = document.activeElement as HTMLElement | null;
    await nextTick();
    // Focus the sheet itself (it is tabindex="-1"); Tab then enters the list.
    sheetEl.value?.focus();
  } else if (lastFocused) {
    lastFocused.focus();
    lastFocused = null;
  }
});

function getUrl() {
  return window.location.origin + window.location.pathname + `#p-${props.paragraphId.replace('.', '-')}`;
}

function copyLink() {
  navigator.clipboard.writeText(getUrl());
  copied.value = true;
  trackEvent('copy_link', { paragraphId: props.paragraphId });
  setTimeout(() => { copied.value = false; }, 2000);
}

async function shareLink() {
  trackEvent('share', { paragraphId: props.paragraphId });
  const url = getUrl();
  const title = document.title;

  if (navigator.share) {
    try {
      await navigator.share({ title, url });
    } catch (_e) {
      copyLink();
    }
  } else {
    copyLink();
  }
}

// ─── Lifecycle ────────────────────────────────────────────────────────

onMounted(() => {
  mounted.value = true;
  canShare.value = !!navigator.share;
  auth.init().catch(() => {});
});

// ─── Star ────────────────────────────────────────────────────────────
// Language stored with the star is the ROUTE language (props.language = url
// path), not the source language in `languages` ('fr' would mean the modern edition).
const { canStar, showSignIn, starred, toggleStar } = useStarItem(
  () => props.paragraphId,
  () => props.language,
  'paragraph_toolbar',
);

function handleStar() {
  closeMenu();
  toggleStar();
}

function handleSignInToStar() {
  closeMenu();
  trackEvent('auth_sign_in_click', { source: 'paragraph_toolbar_star' });
  if (!localStorage.getItem('auth-consent')) localStorage.setItem('auth-consent', '1');
  auth.signIn();
}

const menuButtonLabel = computed(() => {
  const base = hasGlossaryTags.value
    ? t('paragraph.relatedItems', { count: props.glossaryTags!.length })
    : t('paragraph.options');
  return starred.value ? base + t('stars.starredSuffix') : base;
});

// ─── Report dialog ───────────────────────────────────────────────────

const reportDialog = ref<InstanceType<typeof ReportDialog> | null>(null);

function openReport() {
  closeMenu();
  // Capture any text the user has selected in the paragraph
  const selection = window.getSelection();
  const selectedText = selection?.toString().trim() || '';
  reportDialog.value?.open(selectedText);
}

function handleSignInToReport() {
  closeMenu();
  trackEvent('auth_sign_in_click', { source: 'paragraph_toolbar' });
  // Consent check — same as UserMenu
  if (!localStorage.getItem('auth-consent')) {
    // For toolbar, we use a simple confirm since we can't inline a consent panel here
    // The privacy info is shown on the privacy page
    localStorage.setItem('auth-consent', '1');
  }
  auth.signIn();
}

// Computed: has any glossary tags
const hasGlossaryTags = computed(() => props.glossaryTags && props.glossaryTags.length > 0);
const hasOriginal = computed(() => !!props.originalHtml);
// The flip control shows the code of the language a tap leads to: the
// original's language (usually FR), or the edition's own code to come back.
// The French edition's original is also French, hence "ORIG".
const flipTargetCode = computed(() => {
  if (isFlipped.value) return (props.translationLang || props.language || '').toUpperCase();
  const code = originalLangAttr.value.slice(0, 2).toUpperCase();
  return props.language === 'fr' && code === 'FR' ? 'ORIG' : code;
});
</script>

<template>
  <div class="paragraph-toolbar-container">
    <!-- Minimal toolbar: three dots (menu) + flip to the original -->
    <div class="toolbar" role="toolbar" :aria-label="t('paragraph.options') + ' ' + paragraphId">
      <!-- Three-dot menu button -->
      <button
        @click="toggleMenu"
        class="toolbar__btn toolbar__btn--dots"
        :class="{ 'toolbar__btn--has-tags': hasGlossaryTags }"
        :aria-expanded="isMenuOpen"
        :aria-label="menuButtonLabel"
        :title="menuButtonLabel"
      >
        <svg class="toolbar__icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z" />
        </svg>
      </button>

      <!-- Fleur-de-lis: click to flip (only for translations with original) -->
      <button
        v-if="hasOriginal"
        @click="flip"
        class="toolbar__btn toolbar__btn--flip"
        :class="{ 'toolbar__btn--active': isFlipped }"
        :aria-pressed="isFlipped"
        :aria-label="flipAccessibleName"
        :title="flipLabel"
      ><span aria-hidden="true">{{ flipTargetCode }}</span></button>
    </div>

    <!-- Paragraph content with flip animation -->
    <div
      class="flip-card"
      :class="{ 'is-flipped': isFlipped, 'has-original': hasOriginal }"
    >
      <!-- Front face (A11y WS-D: the rotated-away face is aria-hidden + inert
           so screen readers hear only the visible language) -->
      <div class="card-face card-front" :aria-hidden="isFlipped ? 'true' : undefined" :inert="isFlipped">
        <div class="paragraph-text" :lang="contentLang" v-html="htmlContent" />
      </div>

      <!-- Back face: Original text -->
      <div v-if="hasOriginal" class="card-face card-back" :aria-hidden="!isFlipped ? 'true' : undefined" :inert="!isFlipped">
        <div class="paragraph-text original-text" :lang="originalLangAttr" v-html="originalHtml" />
      </div>
    </div>

    <!-- Bottom sheet modal for menu (teleported to body) -->
    <Teleport v-if="mounted" to="body">
      <Transition name="pt-modal">
        <div v-if="isMenuOpen" class="sheet-backdrop" @click="closeMenu">
          <div
            ref="sheetEl"
            class="sheet-content"
            role="dialog"
            aria-modal="true"
            :aria-label="t('paragraph.options') + ' ' + paragraphId"
            tabindex="-1"
            @click.stop
            @keydown="onSheetKeydown"
          >
            <!-- Close button -->
            <button @click="closeMenu" class="menu-item close-item">
              <svg class="menu-item__icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
              <span>{{ t('common.closeMenu') }}</span>
            </button>

            <!-- Paragraph ID header -->
            <div class="sheet-header">
              <span class="sheet-header__id">{{ paragraphId }}</span>
            </div>

            <!-- Actions section -->
            <div class="menu-section">
              <!-- Flip to original (if available) -->
              <button v-if="hasOriginal" @click="flip(); closeMenu();" class="menu-item">
                <svg class="menu-item__icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                </svg>
                <span>{{ flipLabel }}</span>
              </button>

              <!-- Share button (if Web Share API available) -->
              <button v-if="canShare" @click="shareLink" class="menu-item">
                <svg class="menu-item__icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                <span>{{ t('paragraph.share') }}</span>
              </button>

              <!-- Copy link button -->
              <button @click="copyLink" class="menu-item">
                <svg class="menu-item__icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                <span aria-live="polite">{{ copied ? t('paragraph.copied') : t('paragraph.copyLink') }}</span>
              </button>

              <!-- Star (signed in, incl. offline session) -->
              <button v-if="canStar" @click="handleStar" class="menu-item" :aria-pressed="starred">
                <svg class="menu-item__icon" :fill="starred ? 'currentColor' : 'none'" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.48 3.5a.56.56 0 011.04 0l2.13 5.11a.56.56 0 00.47.35l5.52.44c.5.04.7.66.32.99l-4.2 3.6a.56.56 0 00-.18.56l1.28 5.39a.56.56 0 01-.84.61l-4.73-2.89a.56.56 0 00-.59 0l-4.73 2.89a.56.56 0 01-.84-.61l1.28-5.39a.56.56 0 00-.18-.56l-4.2-3.6a.56.56 0 01.32-.99l5.52-.44a.56.56 0 00.47-.35L11.48 3.5z" />
                </svg>
                <span>{{ starred ? t('stars.starred') : t('stars.star') }}</span>
              </button>

              <!-- Sign in to star (signed out) -->
              <button v-else-if="showSignIn" @click="handleSignInToStar" class="menu-item menu-item--muted">
                <svg class="menu-item__icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.48 3.5a.56.56 0 011.04 0l2.13 5.11a.56.56 0 00.47.35l5.52.44c.5.04.7.66.32.99l-4.2 3.6a.56.56 0 00-.18.56l1.28 5.39a.56.56 0 01-.84.61l-4.73-2.89a.56.56 0 00-.59 0l-4.73 2.89a.56.56 0 01-.84-.61l1.28-5.39a.56.56 0 00-.18-.56l-4.2-3.6a.56.56 0 01.32-.99l5.52-.44a.56.56 0 00.47-.35L11.48 3.5z" />
                </svg>
                <span>{{ t('stars.signInToStar') }}</span>
              </button>

              <!-- Report issue (authenticated) -->
              <button v-if="auth.isAuthenticated && !auth.offline" @click="openReport" class="menu-item">
                <svg class="menu-item__icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>{{ t('report.reportIssue') }}</span>
              </button>

              <!-- Sign in to report (not authenticated) -->
              <button v-else-if="!auth.loading && !auth.offline" @click="handleSignInToReport" class="menu-item menu-item--muted">
                <svg class="menu-item__icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>{{ t('auth.signInToReport') }}</span>
              </button>
              <SignInWhy v-if="!auth.isAuthenticated && !auth.loading && !auth.offline" :page-locale="pageLocale" />
            </div>

            <!-- Glossary tags section -->
            <div v-if="hasGlossaryTags" class="menu-section">
              <div class="section-label">{{ t('paragraph.relatedEntries') }}</div>
              <a
                v-for="tag in glossaryTags"
                :key="tag.id"
                :href="language ? `/${language}/glossary/${tag.id}/` : `/original/glossary/${tag.id}/`"
                class="menu-item glossary-link"
                :class="`category-${tag.category || 'default'}`"
                @click="trackEvent('glossary_tag_click', { tagId: tag.id, tagName: tag.name, source: 'toolbar' }); closeMenu()"
              >
                <svg class="menu-item__icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="getCategoryIcon(tag.category)" />
                </svg>
                <span>{{ tag.name }}</span>
              </a>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Report dialog (separate bottom sheet) -->
    <ReportDialog
      ref="reportDialog"
      :paragraph-id="paragraphId"
      :language="language || translationLang || 'original'"
    />
  </div>
</template>

<style scoped>
/* ─── Container ──────────────────────────────────────────────────────── */

.paragraph-toolbar-container {
  position: relative;
}

/* ─── Toolbar ────────────────────────────────────────────────────────────
   Two controls per paragraph: "⋯" (menu) and the flip to the original, which
   reads as the code of the language a tap leads to ("FR").
   Wide screens (>= 50em — 800px at the default font size; in em so that a
   larger browser font, which widens the text column, also moves the
   breakpoint): the pair sits in the right margin, level with the
   paragraph's first line, so nothing stands between paragraphs; half a line
   of padding on the container takes the place of the old toolbar row.
   Narrow screens: one right-aligned row above the paragraph; on touch screens
   the row is finger-sized and the paragraph gap shrinks to pay for it
   (global.css, ".prose-diary > .paragraph-container > div").
   Joined paragraphs (.para-join) reposition their toolbars in global.css —
   keep these selectors at their present specificity so those rules win. */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.125rem;
  min-height: 0.75rem;
  padding: 0;
  position: relative;
  z-index: 2;
}

/* ─── Toolbar buttons ────────────────────────────────────────────────── */
.toolbar__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.125rem;
  min-width: 2rem;
  min-height: 1.75rem;
  /* Resting controls are readable without hover (low vision, touch). */
  color: var(--text-muted);
  background: transparent;
  border: none;
  border-radius: 0.25rem;
  cursor: pointer;
  transition: color 0.2s;
  line-height: 1;
}

.toolbar__btn:hover,
.toolbar__btn:focus-visible,
.toolbar__btn--active,
.toolbar__btn--has-tags {
  color: var(--accent);
}

/* Flip control: the target language's code, set like a small label */
.toolbar__btn--flip {
  padding-inline: 0.375rem;
  font-family: var(--font-sans);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  user-select: none;
}

/* Flipped: the slip rises into the tool row, so no painted square on top of
   it — an underline marks the active language. */
.toolbar__btn--active {
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

.toolbar__icon {
  width: 1.125rem;
  height: 1.125rem;
  flex-shrink: 0;
}

@media (max-width: 49.99em) and (pointer: coarse) {
  .toolbar {
    margin-right: -0.5rem;
  }

  .toolbar__btn {
    min-width: var(--touch-target);
    min-height: var(--touch-target);
  }
}

@media (min-width: 50em) {
  .paragraph-toolbar-container {
    padding-top: 0.625rem;
  }

  .paragraph-toolbar-container .toolbar {
    position: absolute;
    top: calc(0.625rem + 0.1em);
    left: calc(100% + 0.75rem);
    min-height: 0;
  }

  .toolbar__btn {
    min-height: 2rem;
  }

  /* 8%, not more: the accent label must keep 4.5:1 on its own tint in every
     theme × palette (sepia/default and dark/deuil fell to 4.43 at 12%). */
  .toolbar__btn--active {
    background: color-mix(in srgb, var(--accent) 8%, transparent);
    text-decoration: none;
  }
}

@media (min-width: 50em) and (pointer: coarse) {
  .paragraph-toolbar-container .toolbar {
    gap: 0;
    left: calc(100% + 0.5rem);
  }

  .toolbar__btn {
    min-width: var(--touch-target);
    min-height: var(--touch-target);
  }
}

/* ─── Flip card ──────────────────────────────────────────────────────── */

.flip-card {
  position: relative;
  transform-style: preserve-3d;
  transition: transform 0.6s ease;
}

.flip-card.is-flipped {
  transform: rotateY(180deg);
}

.flip-card:not(.has-original) {
  transform: none !important;
}

.card-face {
  position: relative;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.card-back {
  position: absolute;
  inset: 0;
  transform: rotateY(180deg);
  /* A slip pasted into the text column: kept inside the column (the old
     -1rem margin overhung it by 16px each side), with an oxblood rule. */
  background: var(--bg-secondary, #F5E6D3);
  border-left: 2px solid var(--ornament, #722F37);
  border-radius: 0 0.25rem 0.25rem 0;
  padding: 0.75rem 0.75rem 0.75rem 1rem;
  margin: -0.75rem 0;
}

/* While flipped, stack both faces in one grid cell so the card is as tall as
   the longer text. With the back absolutely positioned, a French paragraph
   longer than its translation spilled past the slip's background onto the
   next paragraph. Unflipped, the back stays absolute so it adds no height. */
.flip-card.is-flipped {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.flip-card.is-flipped > .card-face {
  grid-area: 1 / 1;
}

.flip-card.is-flipped > .card-back {
  position: relative;
  inset: auto;
}

/* ─── Paragraph text ─────────────────────────────────────────────────── */

.paragraph-text {
  font-size: calc(var(--base-font-size, 18px) * var(--reading-font-scale, 1));
  line-height: 1.8;
  color: var(--text-primary, #2C1810);
}

.original-text {
  font-style: italic;
  font-family: var(--font-serif);
  color: var(--text-secondary, #4A3728);
}

/* ─── Bottom sheet modal ─────────────────────────────────────────────── */

.sheet-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-end;
}

.sheet-content {
  width: 100%;
  max-width: 56rem;
  margin: 0 auto;
  max-height: 80dvh;
  background: var(--bg-primary, #FFF8F0);
  border-radius: 1rem 1rem 0 0;
  padding: 1rem;
  overflow-y: auto;
}

@media (pointer: coarse) {
  .sheet-content {
    padding-bottom: calc(1rem + env(safe-area-inset-bottom));
  }

  .menu-item {
    min-height: var(--touch-target);
  }
}

/* Every theme and brand uses the page ground (--bg-primary); the old sepia
   override hardcoded the default brand's #F5E6D3 under atelier/deuil/riviera. */

/* ─── Menu items ─────────────────────────────────────────────────────── */

.close-item {
  font-weight: 600;
  border-bottom: 1px solid var(--border-color, rgba(44, 24, 16, 0.1));
  margin-bottom: 0.5rem;
  padding-bottom: 0.75rem;
  color: var(--color-accent, #9A4707);
}

.close-item:hover {
  background: transparent;
  color: var(--color-accent, #9A4707);
}

.sheet-header {
  padding: 0.5rem 0;
  margin-bottom: 0.5rem;
  border-bottom: 1px solid var(--border-color, rgba(44, 24, 16, 0.1));
}

.sheet-header__id {
  font-size: 0.875rem;
  font-weight: 600;
  font-family: monospace;
  color: var(--text-muted, #5C5650);
}

.menu-section {
  padding: 0.5rem;
}

.menu-section:not(:last-child) {
  border-bottom: 1px solid var(--border-color, rgba(44, 24, 16, 0.1));
}

.section-label {
  font-size: 0.625rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted, #5C5650);
  padding: 0.25rem 0.5rem;
  margin-bottom: 0.25rem;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.5rem;
  font-size: 0.875rem;
  color: var(--text-primary, #2C1810);
  background: transparent;
  border: none;
  border-radius: 0.25rem;
  cursor: pointer;
  text-decoration: none;
  transition: background-color 0.2s;
  text-align: left;
}

[data-theme="dark"] .menu-item {
  color: var(--text-primary);
}

.menu-item:hover {
  background: var(--bg-secondary, #F5E6D3);
}

[data-theme="dark"] .menu-item:hover {
  background: var(--bg-secondary);
}

.menu-item__icon {
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
}

/* Two classes: must outrank the dark theme's .menu-item colour above. */
.menu-item.menu-item--muted {
  color: var(--text-muted, #5C5650);
  font-style: italic;
}

.glossary-link svg {
  color: var(--color-accent, #9A4707);
}

.category-places svg {
  color: #2563EB;
}

.category-culture svg {
  color: #7C3AED;
}

.category-society svg {
  color: #059669;
}

.category-languages svg {
  color: #D97706;
}
</style>

<!-- Transition CSS must be unscoped to work with Teleport to body -->
<style>
.pt-modal-enter-active,
.pt-modal-leave-active {
  transition: opacity 0.2s ease;
}

.pt-modal-leave-active {
  pointer-events: none;
}

.pt-modal-enter-active .sheet-content,
.pt-modal-leave-active .sheet-content {
  transition: transform 0.2s ease;
}

.pt-modal-enter-from,
.pt-modal-leave-to {
  opacity: 0;
}

.pt-modal-enter-from .sheet-content,
.pt-modal-leave-to .sheet-content {
  transform: translateY(100%);
}
</style>
