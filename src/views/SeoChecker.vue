<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowUpRight, Check, ChevronRight, CircleAlert, Globe2, LoaderCircle, Search, Sparkles } from 'lucide-vue-next'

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
          <Sparkles aria-hidden="true" :size="18" />
        </span> <span>sitecheck<span class="brand-dot">.</span></span></a><a class="top-link" href="/">TLK Beauty Store
        <ArrowUpRight aria-hidden="true" :size="15" />
      </a></header>
    <section class="hero">
      <div class="eyebrow"><span class="eyebrow-dot"></span> FREE WEBSITE SEO AUDIT</div>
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
    <footer><span>© {{ new Date().getFullYear() }} Sitecheck</span><span>Built for a better web <span
          class="footer-heart">✳</span></span></footer>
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
  --line: #e6ebe7;
  min-height: 100vh;
  background: #f8faf8;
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
  font-weight: 800;
  font-size: 19px;
  letter-spacing: -.7px
}

.brand-icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  background: #dbf3e7;
  color: #168557;
  border-radius: 10px
}

.brand-dot {
  color: #20a66a
}

.top-link {
  font-size: 12px;
  color: #62736b;
  font-weight: 600;
  gap: 5px
}

.hero {
  max-width: 760px;
  margin: 0 auto;
  text-align: center;
  padding: 91px 0 78px
}

.eyebrow,
.section-kicker {
  font-size: 10px;
  letter-spacing: 1.5px;
  font-weight: 700;
  color: #19885b
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid #d9eee2;
  border-radius: 30px;
  background: #f1faf4;
  padding: 8px 13px
}

.eyebrow-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #21ac6a;
  box-shadow: 0 0 0 3px #dbf3e7
}

h1,
h2,
h3,
p {
  margin: 0
}

h1 {
  font: 700 clamp(42px, 6vw, 68px)/1.07 Manrope, sans-serif;
  letter-spacing: -3.4px;
  margin: 23px 0 16px
}

h1 span {
  color: #23865e
}

.intro {
  font-size: 15px;
  line-height: 1.8;
  color: #718078
}

.search-card {
  height: 66px;
  max-width: 680px;
  box-sizing: border-box;
  margin: 35px auto 0;
  padding: 8px 8px 8px 19px;
  background: white;
  border: 1px solid #e1e8e3;
  border-radius: 13px;
  box-shadow: 0 8px 30px #193e2910;
  display: flex;
  align-items: center;
  gap: 12px
}

.globe {
  color: #8b9b92;
  flex: none
}

.search-card input {
  border: 0;
  outline: 0;
  min-width: 0;
  flex: 1;
  font: 500 14px 'DM Sans', sans-serif;
  color: var(--ink);
  background: transparent
}

.search-card button {
  height: 48px;
  padding: 0 19px;
  border: 0;
  border-radius: 9px;
  background: #188558;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  font: 600 12px 'DM Sans', sans-serif;
  cursor: pointer;
  white-space: nowrap;
  transition: .2s
}

.search-card button:hover {
  background: #116c47;
  transform: translateY(-1px)
}

.search-card button:disabled {
  opacity: .75;
  cursor: wait
}

.privacy-note {
  font-size: 11px;
  color: #9ba8a0;
  margin-top: 14px
}

.error-message {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  color: #b3433c;
  font-size: 12px;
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
  font-size: 10px;
  color: #31a170;
  font-weight: 700
}

.feature h3 {
  font: 700 14px Manrope, sans-serif;
  margin: 11px 0 7px
}

.feature p {
  font-size: 12px;
  line-height: 1.65;
  color: var(--muted);
  max-width: 260px
}

.seo-page footer {
  max-width: 1140px;
  margin: auto;
  height: 65px;
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #98a49d;
  font-size: 10px
}

.footer-heart {
  color: #2c9b6a;
  margin-left: 5px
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
  font-size: 9px
}

.result-heading h2 {
  font: 700 24px Manrope, sans-serif;
  letter-spacing: -.7px;
  margin-top: 6px
}

.open-site {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #527264;
  text-decoration: none;
  font-size: 11px;
  font-weight: 600
}

.overview-card {
  border: 1px solid var(--line);
  background: white;
  border-radius: 13px;
  padding: 22px 25px;
  display: flex;
  align-items: center;
  gap: 22px;
  box-shadow: 0 6px 22px #193e2908
}

.score-ring {
  width: 80px;
  height: 80px;
  flex: none;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: conic-gradient(#26a76c var(--score), #edf1ee 0);
  position: relative
}

.score-ring:before {
  content: '';
  position: absolute;
  inset: 6px;
  border-radius: 50%;
  background: white
}

.score-ring div {
  position: relative;
  display: flex;
  align-items: baseline
}

.score-ring strong {
  font: 700 24px Manrope, sans-serif
}

.score-ring span {
  font-size: 10px;
  color: #849188
}

.overview-copy {
  min-width: 0
}

.overview-copy h3 {
  font: 700 15px Manrope, sans-serif;
  overflow-wrap: anywhere
}

.overview-copy p {
  color: #718078;
  font-size: 12px;
  line-height: 1.55;
  margin: 5px 0 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden
}

.overview-copy>span {
  font-size: 10px;
  color: #19885b;
  font-weight: 600
}

.audit-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 13px
}

.audit-card {
  background: white;
  border: 1px solid var(--line);
  border-radius: 11px;
  padding: 15px;
  display: flex;
  align-items: flex-start;
  gap: 11px;
  min-width: 0
}

.audit-number {
  font: 600 9px 'DM Sans', sans-serif;
  color: #a4afa8;
  padding-top: 3px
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
  color: #168558;
  background: #eaf7ef
}

.audit-icon.warning {
  color: #b5791c;
  background: #fff5df
}

.audit-icon.bad {
  color: #ba4f47;
  background: #fff0ee
}

.audit-text {
  min-width: 0;
  flex: 1
}

.audit-text h3 {
  font: 700 11px Manrope, sans-serif;
  margin: 1px 0 5px
}

.audit-text p {
  font-size: 10px;
  line-height: 1.55;
  color: #77847c;
  overflow-wrap: anywhere
}

.audit-arrow {
  color: #b8c1bb;
  flex: none;
  margin-top: 5px
}

.report-footnote {
  font-size: 10px;
  color: #98a49d;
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
    font-size: 13px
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
    font-size: 12px
  }

  .search-card button {
    height: 44px;
    padding: 0 12px;
    font-size: 11px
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
    font-size: 10px;
    max-width: 48%;
    overflow: hidden
  }

  .seo-page footer {
    font-size: 9px
  }

  .audit-card {
    padding: 13px
  }

  .privacy-note {
    line-height: 1.6
  }
}
</style>
