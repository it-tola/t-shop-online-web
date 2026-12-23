import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')

// Load shared environment variables; Vite loads .env.development in development mode.
const envPath = path.resolve(rootDir, '.env')

if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath })
}

const siteUrl = (
  process.env.VITE_SITE_URL ||
  process.env.SITE_URL ||
  'https://tolaretail.vercel.app'
).replace(/\/+$/, '')

const defaultApiBaseUrl = 'https://skincarestoreapi.onrender.com/api/v1'
const configuredApiBaseUrl =
  process.env.SITEMAP_API_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.VITE_API_REMOTE_URL ||
  defaultApiBaseUrl
const apiBaseUrl = configuredApiBaseUrl.startsWith('/')
  ? defaultApiBaseUrl
  : configuredApiBaseUrl.replace(/\/+$/, '').replace(/\/api\/v\d+$/i, '') + '/api/v1'
const today = new Date().toISOString().split('T')[0]
const productPageSize = 100

// Keep only routes that are publicly accessible without an account.
const publicRoutes = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/inventory', priority: '0.9', changefreq: 'daily' },
  { path: '/prices', priority: '0.8', changefreq: 'daily' },
]

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function formatUrl({ loc, lastmod, changefreq, priority }) {
  return `    <url>
        <loc>${escapeXml(loc)}</loc>
        <lastmod>${escapeXml(lastmod)}</lastmod>${changefreq ? `
        <changefreq>${changefreq}</changefreq>` : ''}${priority ? `
        <priority>${priority}</priority>` : ''}
    </url>`
}

async function fetchProducts() {
  const products = []

  try {
    let totalPages = 1
    for (let page = 0; page < totalPages; page += 1) {
      const url = new URL(`${apiBaseUrl}/product`)
      url.searchParams.set('page', String(page))
      url.searchParams.set('size', String(productPageSize))
      url.searchParams.set('status', 'true')

      const response = await fetch(url, { signal: AbortSignal.timeout(20_000) })
      if (!response.ok) {
        throw new Error(`Catalog API returned HTTP ${response.status} for page ${page}`)
      }

      const payload = await response.json()
      const data = payload?.data && !Array.isArray(payload.data)
        ? payload.data
        : payload

      if (!Array.isArray(data?.content) || !Number.isInteger(data.totalPage) || data.totalPage < 0) {
        throw new Error(`Catalog API returned an unexpected page response for page ${page}`)
      }

      totalPages = data.totalPage
      products.push(...data.content)
    }

    return products
  } catch (error) {
    console.warn(
      `Warning: Could not load products for sitemap (${error.message}). ` +
      'Only public static routes will be included; retry when the catalog API is available.',
    )
    return []
  }
}

function getProductUrls(products) {
  return products
    .filter((product) => product?.isActive === true && typeof product.id === 'string' && product.id.length > 0)
    .map((product) => ({
      loc: `${siteUrl}/product-detail/${encodeURIComponent(product.id)}`,
      lastmod: product.updatedAt && !Number.isNaN(Date.parse(product.updatedAt))
        ? new Date(product.updatedAt).toISOString().split('T')[0]
        : today,
    }))
}

function generateSitemapXml(urls) {
  const entries = urls.map(formatUrl).join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${entries}
</urlset>
`
}

const products = await fetchProducts()
const productUrls = getProductUrls(products)
const sitemapUrls = [
  ...publicRoutes.map((route) => ({
    loc: `${siteUrl}${route.path}`,
    lastmod: today,
    changefreq: route.changefreq,
    priority: route.priority,
  })),
  ...productUrls,
]
const sitemapContent = generateSitemapXml(sitemapUrls)
const sitemapDest = path.resolve(rootDir, 'public', 'sitemap.xml')
fs.writeFileSync(sitemapDest, sitemapContent, 'utf-8')
console.log(
  `Generated sitemap.xml for ${siteUrl} at public/sitemap.xml ` +
  `(${publicRoutes.length} public routes, ${productUrls.length} products)`,
)
