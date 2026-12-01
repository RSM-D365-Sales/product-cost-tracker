import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { PAGES, type PageId } from '../../../../lib/route'
import { isEmbedded } from '../../../../lib/embed'
import rsmLogoWhite from '../../../../assets/rsmus-logo-white.png'
import {
  IconChevronRight,
  IconHelp,
  IconMenu,
  IconSearch,
  IconSettings,
  IconStar,
} from '../../../../components/d365/Icons'

/**
 * The Finance and Operations application frame, SUNSET edition: the title
 * ribbon, module breadcrumb, page caption, then the form body on the light
 * canvas.
 *
 * The ribbon matches the sister SUNSET demos (Pricing-dashboard scenario
 * `sunset`, Inventory-workbench skin-sunset.css): deep plum bar, SUNSET
 * wordmark left, RSM sponsor mark right. The plum and magenta come from the
 * edition's Tailwind tokens (tailwind.config.js). `?embed=1` (or VITE_EMBED=1 —
 * see lib/embed.ts) drops the ribbon when the page is hosted inside a real F&SC
 * workspace that already draws its own bar.
 */

interface AppShellProps {
  /** Small grey breadcrumb above the caption, e.g. "Procurement and sourcing > Inquiries and reports". */
  moduleTrail: string
  /** The form caption. */
  title: string
  company: string
  /** Rendered flush right in the caption row — usually the provider badge. */
  captionAside?: ReactNode
  children: ReactNode
  statusBar?: ReactNode
  /**
   * A docked right-hand sidecar — the Copilot pane. When present, the frame
   * switches to a fixed-height layout: the content column keeps its own
   * scrollbar and the sidecar hugs the right edge at full height, so the form
   * RESIZES next to it instead of being covered by an overlay. Pass null when
   * the sidecar is closed and the page scrolls normally again.
   */
  aside?: ReactNode
  /** Highlighted in the navigation pane. */
  activePageId?: PageId
  onNavigate?: (pageId: PageId) => void
}

export function AppShell({
  moduleTrail,
  title,
  company,
  captionAside,
  children,
  statusBar,
  aside,
  activePageId,
  onNavigate,
}: AppShellProps) {
  const [navOpen, setNavOpen] = useState(false)
  const docked = aside !== null && aside !== undefined && aside !== false

  return (
    <div
      className={
        docked
          ? 'flex h-screen flex-col overflow-hidden bg-canvas'
          : 'flex h-full min-h-screen flex-col bg-canvas'
      }
    >
      {isEmbedded ? null : (
        <NavBar
          company={company}
          navOpen={navOpen}
          onToggleNav={onNavigate ? () => setNavOpen((v) => !v) : undefined}
        />
      )}

      {navOpen && onNavigate ? (
        <NavPane
          activePageId={activePageId}
          onNavigate={(id) => {
            onNavigate(id)
            setNavOpen(false)
          }}
          onDismiss={() => setNavOpen(false)}
        />
      ) : null}

      <div className={docked ? 'flex min-h-0 flex-1' : 'flex-1'}>
        <div className={docked ? 'min-w-0 flex-1 overflow-y-auto' : undefined}>
          <div className="mx-auto w-full max-w-[1600px] px-4 pb-8 pt-3">
            <div className="mb-1 flex items-center gap-2 text-sm text-ink-secondary">
              <span>{moduleTrail}</span>
            </div>

            <div className="mb-3 flex items-start gap-2">
              <h1 className="font-display text-xl font-semibold leading-7 text-midnight">
                {title}
              </h1>
              <button
                type="button"
                className="f-btn-icon mt-[2px]"
                title="Add to favorites"
                aria-label="Add to favorites"
              >
                <IconStar className="h-4 w-4" />
              </button>
              <div className="ml-auto">{captionAside}</div>
            </div>

            {children}
          </div>
        </div>

        {aside}
      </div>

      {statusBar ? (
        <footer className="sticky bottom-0 border-t border-stroke bg-[#F3F2F1] px-4 py-[6px] text-sm text-ink-secondary">
          <div className="mx-auto w-full max-w-[1600px]">{statusBar}</div>
        </footer>
      ) : null}
    </div>
  )
}

/** Signed-in demo persona — fictional; the same planner the inventory workbench signs in as. */
const PERSONA = { initials: 'DW', name: 'Dana Whitfield', title: 'Inventory & Fulfillment Planner' }

const MAGENTA = '#D41367'

/**
 * SUNSET wordmark on the plum ribbon: a generic rising-sun glyph in SUNSET
 * magenta beside a typeset wordmark — the same drawing the pricing dashboard's
 * SunsetLogo and the inventory workbench's sunset-wordmark-on-plum.svg use.
 * Deliberately not a reproduction of the SUNSET® logo artwork; swap in the
 * official SVG here if Mastronardi supplies one.
 */
function SunsetLogo() {
  const rays = [-90, -135, -45, -165, -15].map((deg) => {
    const a = (deg * Math.PI) / 180
    return {
      x1: 50 + Math.cos(a) * 34,
      y1: 62 + Math.sin(a) * 34,
      x2: 50 + Math.cos(a) * 44,
      y2: 62 + Math.sin(a) * 44,
    }
  })
  return (
    <span className="flex items-center gap-[8px]" aria-label="SUNSET" role="img">
      <svg viewBox="0 0 100 80" height="26" aria-hidden="true">
        <path d="M22 62a28 28 0 0 1 56 0z" fill={MAGENTA} />
        {rays.map((r, i) => (
          <line key={i} {...r} stroke={MAGENTA} strokeWidth="6" strokeLinecap="round" />
        ))}
        <line x1="12" y1="72" x2="88" y2="72" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <span
        className="font-display text-[19px] font-bold leading-none tracking-[0.1em]"
        aria-hidden="true"
      >
        SUNSET
      </span>
    </span>
  )
}

function NavBar({
  company,
  navOpen,
  onToggleNav,
}: {
  company: string
  navOpen: boolean
  onToggleNav?: () => void
}) {
  return (
    <header className="flex h-[48px] shrink-0 items-center gap-1 bg-nav px-2 text-nav-text">
      <button
        type="button"
        onClick={onToggleNav}
        aria-expanded={onToggleNav ? navOpen : undefined}
        className="flex h-[32px] w-[32px] items-center justify-center transition-colors hover:bg-nav-hover"
        aria-label="Expand the navigation pane"
        title="Expand the navigation pane"
      >
        <IconMenu className="h-4 w-4" />
      </button>

      <span className="ml-1">
        <SunsetLogo />
      </span>

      <span className="mx-3 h-5 w-px bg-white/25" aria-hidden="true" />

      <span className="mr-3 font-display text-md font-semibold tracking-tight">
        Finance and Operations
      </span>

      <div className="hidden min-w-0 flex-1 items-center md:flex">
        <div className="relative w-full max-w-[380px]">
          <IconSearch className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60" />
          <input
            className="h-[28px] w-full border border-white/25 bg-white/10 pl-7 pr-2 text-base text-white outline-none transition-colors placeholder:text-white/55 hover:bg-white/15 focus:border-rsmblue focus:bg-white/20"
            placeholder="Search for a page"
            aria-label="Search for a page"
          />
        </div>
      </div>

      <div className="ml-auto flex items-center gap-1">
        <span
          className="mr-1 border border-white/25 px-2 py-[2px] text-sm tracking-wide"
          title="Legal entity"
        >
          {company}
        </span>
        <NavIconButton label="Settings">
          <IconSettings className="h-4 w-4" />
        </NavIconButton>
        <NavIconButton label="Help">
          <IconHelp className="h-4 w-4" />
        </NavIconButton>

        {/* RSM sponsor mark, as on the sister SUNSET demos: right end of the
            ribbon, divider before it, avatar after it. */}
        <span className="mx-2 h-6 w-px bg-white/25" aria-hidden="true" />
        <span className="flex items-center gap-[6px]">
          <span className="text-xs text-[#DDCDE2]">Powered by</span>
          <img src={rsmLogoWhite} alt="RSM" className="h-[22px] w-auto" />
        </span>

        <div
          className="ml-3 flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#D41367] text-sm font-semibold"
          title={`Signed in as ${PERSONA.name}, ${PERSONA.title}`}
        >
          {PERSONA.initials}
        </div>
      </div>
    </header>
  )
}

/**
 * The F&O navigation pane: modules down the left, the pages inside them
 * underneath. Only inquiry forms are listed because they are the only ones that
 * exist — a fake module tree would be more misleading than a short true one.
 */
function NavPane({
  activePageId,
  onNavigate,
  onDismiss,
}: {
  activePageId?: PageId
  onNavigate: (pageId: PageId) => void
  onDismiss: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onDismiss])

  const modules = [...new Set(PAGES.map((p) => p.module))]

  return (
    <>
      <div
        className="fixed inset-0 top-[48px] z-20 bg-black/20"
        onClick={onDismiss}
        aria-hidden="true"
      />
      <nav
        aria-label="Navigation pane"
        className="fixed left-0 top-[48px] z-30 h-[calc(100%-48px)] w-[300px] overflow-auto border-r border-stroke bg-surface shadow-flyout"
      >
        <div className="border-b border-stroke-subtle px-3 py-2 text-sm font-semibold text-ink-secondary">
          Modules
        </div>
        {modules.map((module) => (
          <div key={module} className="border-b border-stroke-subtle py-1">
            <div className="px-3 py-1 text-sm font-semibold text-ink">
              {module}
            </div>
            {PAGES.filter((p) => p.module === module).map((page) => {
              const active = page.id === activePageId
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => onNavigate(page.id)}
                  aria-current={active ? 'page' : undefined}
                  className={[
                    'flex w-full items-center gap-1 py-[5px] pl-5 pr-3 text-left text-base transition-colors',
                    active
                      ? 'border-l-[3px] border-brand bg-brand-tint pl-[17px] font-semibold text-brand'
                      : 'hover:bg-[#F3F2F1]',
                  ].join(' ')}
                >
                  <IconChevronRight className="h-3 w-3 shrink-0 text-ink-secondary" />
                  {page.title}
                </button>
              )
            })}
          </div>
        ))}
      </nav>
    </>
  )
}

function NavIconButton({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className="flex h-[32px] w-[32px] items-center justify-center transition-colors hover:bg-nav-hover"
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  )
}
