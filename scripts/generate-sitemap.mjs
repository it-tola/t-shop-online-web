import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')

// Load environment variables (.env.production first, then .env)
const envProdPath = path.resolve(rootDir, '.env.production')
const envPath = path.resolve(rootDir, '.env')

if (fs.existsSync(envProdPath)) {
  dotenv.config({ path: envProdPath })
}
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath })
}

const siteUrl = (
  process.env.VITE_SITE_URL ||
  process.env.SITE_URL ||
  'https://tolaretail.vercel.app'
).replace(/\/+$/, '')

const today = new Date().toISOString().split('T')[0]

// Define public routes with their SEO priority and change frequency
const publicRoutes = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/inventory', priority: '0.9', changefreq: 'daily' },
  { path: '/prices', priority: '0.8', changefreq: 'daily' },
  { path: '/search', priority: '0.8', changefreq: 'weekly' },
  { path: '/ai', priority: '0.7', changefreq: 'monthly' },
  { path: '/register', priority: '0.6', changefreq: 'monthly' },
]

function generateSitemapXml() {
  const urls = publicRoutes
    .map(
      (r) => `    <url>
        <loc>${siteUrl}${r.path}</loc>
        <lastmod>${today}</lastmod>
        <changefreq>${r.changefreq}</changefreq>
        <priority>${r.priority}</priority>
    </url>`
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${urls}
</urlset>
`
}

const sitemapContent = generateSitemapXml()
const sitemapDest = path.resolve(rootDir, 'public', 'sitemap.xml')
fs.writeFileSync(sitemapDest, sitemapContent, 'utf-8')
console.log(`✓ Generated sitemap.xml for ${siteUrl} at public/sitemap.xml (${publicRoutes.length} URLs)`)
