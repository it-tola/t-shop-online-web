<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowUpRight, Check, ChevronRight, CircleAlert, Globe2, LoaderCircle, Search } from 'lucide-vue-next'

type Audit = { title: string; detail: string; status: 'good' | 'warning' | 'bad' }
const url = ref('https://tolaretail.vercel.app/')
const loading = ref(false)
const error = ref('')
const checkedUrl = ref('')
const checkedHost = computed(() => { try { return new URL(checkedUrl.value).hostname } catch { return '' } })
const pageTitle = ref('')
const description = ref('')
const audits = ref<Audit[]>([])
const score = computed(() => audits.value.length ? Math.round(audits.value.filter(x => x.status === 'good').length / audits.value.length * 100) : 0)

function getMeta(doc: Document, selector: string, attr = 'content') {
  return doc.querySelector<HTMLMetaElement>(selector)?.getAttribute(attr)?.trim() || ''
}

async function checkSite() {
  error.value = ''
  let target: URL
  try {
    target = new URL(url.value.trim())
    if (!['http:', 'https:'].includes(target.protocol)) throw new Error()
  } catch {
    error.value = 'Enter a valid website URL, including https://'
    return
  }
  loading.value = true
  try {
    const response = await fetch(target.href, { headers: { Accept: 'text/html' }, signal: AbortSignal.timeout(15000) })
    if (!response.ok) throw new Error(`The website responded with ${response.status}.`)
    const html = await response.text()
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const title = doc.title.trim()
    const desc = getMeta(doc, 'meta[name="description"]')
    const canonical = doc.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href || ''
    const headings = [...doc.querySelectorAll('h1')]
    const images = [...doc.images]
    const robots = getMeta(doc, 'meta[name="robots"]')
    const viewport = getMeta(doc, 'meta[name="viewport"]')
    const ogTitle = getMeta(doc, 'meta[property="og:title"]')
    pageTitle.value = title || 'No page title found'
    description.value = desc || 'No meta description found'
    checkedUrl.value = target.href
    audits.value = [
      { title: 'Page title', detail: title ? `${title.length} characters${title.length >= 30 && title.length <= 60 ? ' · Good length' : ' · Aim for 30–60 characters'}` : 'Add a descriptive <title> tag.', status: !title ? 'bad' : title.length >= 30 && title.length <= 60 ? 'good' : 'warning' },
      { title: 'Meta description', detail: desc ? `${desc.length} characters${desc.length >= 120 && desc.length <= 160 ? ' · Good length' : ' · Aim for 120–160 characters'}` : 'Add a unique meta description.', status: !desc ? 'bad' : desc.length >= 120 && desc.length <= 160 ? 'good' : 'warning' },
      { title: 'H1 heading', detail: headings.length === 1 ? `One H1 found: “${headings[0].textContent?.trim().slice(0, 90)}”` : headings.length ? `${headings.length} H1 headings found. Use one clear H1 per page.` : 'Add one clear H1 to describe this page.', status: headings.length === 1 ? 'good' : headings.length ? 'warning' : 'bad' },
      { title: 'Canonical URL', detail: canonical ? `Points to ${canonical}` : 'No canonical link found.', status: canonical ? 'good' : 'warning' },
      { title: 'Mobile viewport', detail: viewport ? 'Viewport meta tag is present.' : 'Add a viewport meta tag for mobile devices.', status: viewport ? 'good' : 'bad' },
      { title: 'Image alt text', detail: images.length ? `${images.filter(i => i.hasAttribute('alt')).length} of ${images.length} images have alt attributes.` : 'No images found on the page.', status: !images.length || images.every(i => i.hasAttribute('alt')) ? 'good' : 'warning' },
      { title: 'Open Graph title', detail: ogTitle ? 'Social sharing title is set.' : 'Add og:title to improve social sharing previews.', status: ogTitle ? 'good' : 'warning' },
      { title: 'Indexing directive', detail: robots ? `Robots: ${robots}` : 'No robots directive found (search engines use their default).', status: /noindex/i.test(robots) ? 'bad' : 'good' },
      { title: 'HTTPS', detail: target.protocol === 'https:' ? 'The website uses a secure HTTPS connection.' : 'Use HTTPS to secure the connection.', status: target.protocol === 'https:' ? 'good' : 'bad' },
    ]
  } catch (err) {
    error.value = err instanceof TypeError
      ? 'The page could not be read. This site may block browser access (CORS); try a CORS-enabled URL or paste the page HTML in a server-backed checker.'
      : err instanceof Error ? err.message : 'Could not check this website. Please try again.'
  } finally { loading.value = false }
}
</script>

<template>
  <main class="seo-page">
    <header class="topbar"><a class="brand" href="/"><span class="brand-icon">
          <Search aria-hidden="true" :size="16" />
        </span> <span>sitecheck<span class="brand-dot">.</span></span></a><a class="top-link" href="/">TLK Beauty Store
        <ArrowUpRight aria-hidden="true" :size="15" />
      </a></header>
    <section class="hero">
      <div class="eyebrow">WEBSITE SEO AUDIT</div>
      <h1>Make your website<br /><span>easier to find.</span></h1>
      <p class="intro">Get a quick, clear snapshot of the SEO essentials on any webpage.<br class="desktop-break" /> No
        account needed. Just enter a URL and see what to improve.</p>
      <form class="search-card" @submit.prevent="checkSite">
        <Globe2 aria-hidden="true" :size="19" class="globe" />
        <input v-model="url" aria-label="Website URL" placeholder="https://example.com" type="url" />
        <button type="submit" :disabled="loading" aria-label="loading">
          <LoaderCircle v-if="loading" :size="17" class="spin" aria-hidden="true"/>
          <Search v-else :size="17" aria-hidden="true" /> {{ loading ? 'Checking…' : 'Check website' }}
        </button>
      </form>
      <p v-if="error" class="error-message">
        <CircleAlert aria-hidden="true" :size="16" /> {{ error }}
      </p>
      <p v-else class="privacy-note">Quick on-page checks · Results are based on the HTML your browser can access</p>
    </section>

    <section v-if="audits.length" class="results" aria-live="polite">
      <div class="result-heading">
        <div><span class="section-kicker">YOUR REPORT</span>
          <h2>SEO overview</h2>
        </div><a class="open-site" :href="checkedUrl" target="_blank" rel="noopener">{{ checkedHost }}
          <ArrowUpRight aria-hidden="true" :size="15" />
        </a>
      </div>
      <div class="overview-card">
        <div class="score-ring" :style="{ '--score': `${score}%` }">
          <div><strong>{{ score }}</strong><span>/ 100</span></div>
        </div>
        <div class="overview-copy">
          <h3>{{ pageTitle }}</h3>
          <p>{{ description }}</p><span>{{audits.filter(a => a.status === 'good').length}} of {{ audits.length }}
            checks look good</span>
        </div>
      </div>
      <div class="audit-grid">
        <article v-for="(audit, i) in audits" :key="audit.title" class="audit-card">
          <span class="audit-number">{{ String(i + 1).padStart(2, '0') }}</span>
          <span :class="['audit-icon', audit.status]">
            <Check aria-hidden="true" v-if="audit.status === 'good'" :size="16" />
            <CircleAlert v-else :size="16" aria-hidden="true" />
          </span>
          <div class="audit-text">
            <h3>{{ audit.title }}</h3>
            <p>{{ audit.detail }}</p>
          </div>
          <ChevronRight :size="16" class="audit-arrow" aria-hidden="true" />
        </article>
      </div>
      <p class="report-footnote">This lightweight audit checks the HTML returned to your browser. It doesn’t measure
        rankings, page speed, backlinks, or server-side SEO.</p>
    </section>

    <section v-else class="features">
      <div class="feature"><span>01</span>
        <h3>On-page essentials</h3>
        <p>Titles, descriptions, headings, and canonical URLs in one glance.</p>
      </div>
      <div class="feature"><span>02</span>
        <h3>Technical signals</h3>
        <p>Check mobile setup, image alt attributes, indexing, and HTTPS.</p>
      </div>
      <div class="feature"><span>03</span>
        <h3>Clear next steps</h3>
        <p>Understand what’s working and what you can improve next.</p>
      </div>
    </section>
    <footer><span>© {{ new Date().getFullYear() }} Tola Retail</span><span>On-page HTML audit</span></footer>
  </main>
</template>

<style scoped>
:global(body:has(.seo-page)),
:global(body:has(.seo-page) #app) {
  height: auto;
  min-height: 100%;
}

.seo-page {
  --ink: var(--app-text-primary);
  --muted: var(--app-text-secondary);
  --line: var(--color-app-line, #e3ebe6);
  min-height: 100vh;
  background: var(--color-app-canvas, #f5f8f6);
  font-family: var(--app-font-family);
  padding: 0 7vw;
  box-sizing: border-box
}

.topbar {
  height: 76px;
  max-width: 1140px;
  margin: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--line)
}

.brand,
.top-link {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--ink);
  font-weight: 700
}

.brand {
  font-weight: 700;
  font-size: 18px;
  letter-spacing: -0.4px
}

.brand-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  background: var(--app-color-light);
  color: var(--app-color);
  border-radius: 8px
}

.brand-dot {
  color: var(--app-color)
}

.top-link {
  font-size: 16px;
  color: var(--muted);
  font-weight: 500;
  gap: 5px
}

.hero {
  max-width: 760px;
  margin: 0 auto;
  text-align: center;
  padding: 72px 0 64px
}

.eyebrow,
.section-kicker {
  font-size: 16px;
  letter-spacing: 0.08em;
  font-weight: 600;
  color: var(--app-color)
}

.eyebrow {
  display: inline-block;
  margin-bottom: 4px
}

h1,
h2,
h3,
p {
  margin: 0
}

h1 {
  font-family: var(--app-font-family);
  font-weight: 700;
  font-size: clamp(36px, 5vw, 56px);
  line-height: 1.08;
  letter-spacing: -0.03em;
  margin: 14px 0 16px;
  color: var(--ink)
}

h1 span {
  color: var(--app-color)
}

.intro {
  font-size: 16px;
  line-height: 1.65;
  color: var(--muted)
}

.search-card {
  height: 60px;
  max-width: 660px;
  box-sizing: border-box;
  margin: 32px auto 0;
  padding: 6px 6px 6px 16px;
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--line);
  border-radius: 10px;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
  display: flex;
  align-items: center;
  gap: 10px
}

.globe {
  color: var(--app-text-muted);
  flex: none
}

.search-card input {
  border: 0;
  outline: 0;
  min-width: 0;
  flex: 1;
  font: 500 15px var(--app-font-family);
  color: var(--ink);
  background: transparent
}

.search-card button {
  height: 46px;
  padding: 0 18px;
  border: 0;
  border-radius: 8px;
  background: var(--app-color);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font: 600 14px var(--app-font-family);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 160ms ease
}

.search-card button:hover:not(:disabled) {
  background: var(--app-color-hover)
}

.search-card button:disabled {
  opacity: .75;
  cursor: wait
}

.privacy-note {
  font-size: 16px;
  color: var(--app-text-muted);
  margin-top: 12px
}

.error-message {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  color: #b3433c;
  font-size: 16px;
  margin-top: 14px
}

.spin {
  animation: spin 1s linear infinite
}

@keyframes spin {
  to {
    transform: rotate(360deg)
  }
}

.features {
  max-width: 1040px;
  margin: 0 auto 78px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 38px;
  border-top: 1px solid var(--line);
  padding-top: 30px
}

.feature>span {
  font-size: 16px;
  color: var(--app-color);
  font-weight: 600
}

.feature h3 {
  font-family: var(--app-font-family);
  font-weight: 600;
  font-size: 16px;
  margin: 8px 0 6px;
  color: var(--ink)
}

.feature p {
  font-size: 16px;
  line-height: 1.6;
  color: var(--muted);
  max-width: 280px
}

.seo-page footer {
  max-width: 1140px;
  margin: auto;
  height: 64px;
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--app-text-muted);
  font-size: 16px
}

.results {
  max-width: 850px;
  margin: 0 auto 70px
}

.result-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  margin: 0 0 18px
}

.section-kicker {
  font-size: 16px
}

.result-heading h2 {
  font-family: var(--app-font-family);
  font-weight: 700;
  font-size: 24px;
  letter-spacing: -0.02em;
  margin-top: 4px
}

.open-site {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--app-color);
  text-decoration: none;
  font-size: 16px;
  font-weight: 500
}

.overview-card {
  border: 1px solid var(--line);
  background: var(--color-surface, #ffffff);
  border-radius: 12px;
  padding: 20px 24px;
  display: flex;
  align-items: center;
  gap: 20px;
}

.score-ring {
  width: 80px;
  height: 80px;
  flex: none;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: conic-gradient(var(--app-color) var(--score), var(--color-surface-container, #e2e8f0) 0);
  position: relative
}

.score-ring:before {
  content: '';
  position: absolute;
  inset: 6px;
  border-radius: 50%;
  background: var(--color-surface, #ffffff)
}

.score-ring div {
  position: relative;
  display: flex;
  align-items: baseline
}

.score-ring strong {
  font-family: var(--app-font-family);
  font-weight: 700;
  font-size: 24px
}

.score-ring span {
  font-size: 16px;
  color: var(--app-text-muted)
}

.overview-copy {
  min-width: 0
}

.overview-copy h3 {
  font-family: var(--app-font-family);
  font-weight: 600;
  font-size: 16px;
  overflow-wrap: anywhere
}

.overview-copy p {
  color: var(--muted);
  font-size: 16px;
  line-height: 1.5;
  margin: 4px 0 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden
}

.overview-copy>span {
  font-size: 16px;
  color: var(--app-color);
  font-weight: 600
}

.audit-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 13px
}

.audit-card {
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 15px;
  display: flex;
  align-items: flex-start;
  gap: 11px;
  min-width: 0
}

.audit-number {
  font: 600 12px var(--app-font-family);
  color: var(--app-text-muted);
  padding-top: 2px
}

.audit-icon {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  flex: none
}

.audit-icon.good {
  color: var(--color-success);
  background: var(--color-success-container)
}

.audit-icon.warning {
  color: var(--color-warning);
  background: var(--color-warning-container)
}

.audit-icon.bad {
  color: var(--color-error);
  background: var(--color-error-container)
}

.audit-text {
  min-width: 0;
  flex: 1
}

.audit-text h3 {
  font-family: var(--app-font-family);
  font-weight: 600;
  font-size: 16px;
  margin: 1px 0 4px
}

.audit-text p {
  font-size: 16px;
  line-height: 1.5;
  color: var(--muted);
  overflow-wrap: anywhere
}

.audit-arrow {
  color: var(--app-text-muted);
  flex: none;
  margin-top: 5px
}

.report-footnote {
  font-size: 16px;
  color: var(--app-text-muted);
  line-height: 1.6;
  margin: 14px 0
}

.desktop-break {
  display: block
}

@media(max-width:650px) {
  .seo-page {
    padding: 0 20px
  }

  .topbar {
    height: 64px
  }

  .top-link {
    font-size: 0
  }

  .top-link svg {
    width: 18px;
    height: 18px
  }

  .hero {
    padding: 68px 0 55px
  }

  h1 {
    letter-spacing: -2px
  }

  .intro {
    font-size: 16px
  }

  .desktop-break {
    display: none
  }

  .search-card {
    height: auto;
    min-height: 58px;
    padding: 7px 7px 7px 12px;
    gap: 8px
  }

  .search-card input {
    font-size: 16px
  }

  .search-card button {
    height: 44px;
    padding: 0 12px;
    font-size: 16px
  }

  .features {
    grid-template-columns: 1fr;
    gap: 21px;
    margin-bottom: 48px;
    padding-top: 25px
  }

  .feature h3 {
    margin-top: 5px
  }

  .feature p {
    max-width: none
  }

  .audit-grid {
    grid-template-columns: 1fr
  }

  .overview-card {
    padding: 17px;
    gap: 15px
  }

  .score-ring {
    width: 66px;
    height: 66px
  }

  .score-ring strong {
    font-size: 21px
  }

  .result-heading h2 {
    font-size: 21px
  }

  .open-site {
    font-size: 16px;
    max-width: 48%;
    overflow: hidden
  }

  .seo-page footer {
    font-size: 16px
  }

  .audit-card {
    padding: 13px
  }

  .privacy-note {
    line-height: 1.6
  }
}
</style>
