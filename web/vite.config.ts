import { existsSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, normalizePath, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * VITE_EDITION picks another edition of the app at build time, so one repo can
 * host several Cloudflare Pages projects. Unset, none of this runs and the
 * build is the default edition, byte for byte.
 */
const EDITIONS = {
  wheels: {
    // The header reads VITE_COMPANY straight from the env; a project that
    // forgets the variable must not fall through to the default edition's.
    company: 'NWR',
    title: 'Product cost inquiry — Northline',
    /** Neutral ring favicon, inlined like the default one so no host path can 404. */
    favicon:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='11' fill='none' stroke='%2300153D' stroke-width='6'/%3E%3C/svg%3E",
  },
  sunset: {
    company: 'MPL',
    title: 'Product cost inquiry — SUNSET',
    /** The sister SUNSET demos' rising-sun favicon (plum tile, magenta sun), inlined. */
    favicon:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%232a0f33'/%3E%3Cpath d='M12 42a20 20 0 0 1 40 0z' fill='%23d41367'/%3E%3Cg stroke='%23d41367' stroke-width='4' stroke-linecap='round'%3E%3Cpath d='M32 12v6M15 19l4 4M49 19l-4 4M8 33h5M56 33h-5'/%3E%3C/g%3E%3Cpath d='M10 48h44' stroke='%23ffffff' stroke-width='4' stroke-linecap='round'/%3E%3C/svg%3E",
  },
} as const

type EditionName = keyof typeof EDITIONS

const requested = process.env.VITE_EDITION
const edition: EditionName | undefined =
  requested && requested in EDITIONS ? (requested as EditionName) : undefined

if (edition) process.env.VITE_COMPANY ||= EDITIONS[edition].company

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), 'src')

/**
 * Redirects any relative import of `src/<path>` to
 * `src/editions/<name>/<path>` when that file exists, so an edition overrides
 * exactly the modules it needs and nothing in the default edition branches.
 * Also retitles index.html, which is not a module.
 */
function editionOverrides(name: EditionName): Plugin {
  const { favicon, title } = EDITIONS[name]
  const editionRoot = resolve(SRC, 'editions', name)

  return {
    name: 'edition-overrides',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!importer || !source.startsWith('.')) return null
      const target = resolve(dirname(importer.split('?')[0]), source)
      const rel = relative(SRC, target)
      if (rel.startsWith('..') || rel.startsWith(`editions${sep}`)) return null

      for (const ext of ['.ts', '.tsx']) {
        const candidate = resolve(editionRoot, `${rel}${ext}`)
        if (existsSync(candidate)) return normalizePath(candidate)
      }
      return null
    },
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replace(/<!--[\s\S]*?-->\s*/g, '')
          .replace(
            /<link rel="icon"[^>]*>/,
            `<link rel="icon" type="image/svg+xml" href="${favicon}" />`,
          )
          .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`),
    },
  }
}

// BASE_PATH lets this deploy under a GitHub Pages subpath (e.g. /po-receipt-tracker/)
// the same way the HarborMaster demo does. Defaults to root for local dev.
export default defineConfig({
  plugins: [react(), ...(edition ? [editionOverrides(edition)] : [])],
  base: process.env.BASE_PATH ?? '/',
  server: {
    port: 5173,
    proxy: {
      // Everything under /api is forwarded to the Node proxy, which holds the
      // Azure AD service principal and talks to D365. Keeping this same-origin
      // in dev means the browser never needs CORS headers from F&SCM.
      '/api': {
        target: process.env.API_ORIGIN ?? 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
})
