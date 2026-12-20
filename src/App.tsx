import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { BookOpen, ClipboardCheck, Database, Dumbbell, LayoutDashboard, Library, Menu, Moon, RefreshCcw, Sun, TerminalSquare, X } from 'lucide-react'
import { LangProvider, useLang, type UiKey } from './lib/i18n'
import { ProgressProvider } from './lib/progress'
import { useTheme } from './lib/theme'
import Dashboard from './pages/Dashboard'
import Learn from './pages/Learn'
import ModulePage from './pages/ModulePage'
import Lab from './pages/Lab'
import Playground from './pages/Playground'
import Practice from './pages/Practice'
import ExercisePage from './pages/ExercisePage'
import Exam from './pages/Exam'
import Reference from './pages/Reference'
import Revision from './pages/Revision'

const NAV: { to: string; key: UiKey; icon: typeof BookOpen }[] = [
  { to: '/', key: 'nav_dashboard', icon: LayoutDashboard },
  { to: '/learn', key: 'nav_learn', icon: BookOpen },
  { to: '/lab', key: 'nav_lab', icon: TerminalSquare },
  { to: '/playground', key: 'nav_playground', icon: Database },
  { to: '/practice', key: 'nav_practice', icon: Dumbbell },
  { to: '/exam', key: 'nav_exam', icon: ClipboardCheck },
  { to: '/revision', key: 'nav_revision', icon: RefreshCcw },
  { to: '/reference', key: 'nav_reference', icon: Library },
]

function Controls() {
  const { lang, setLang, t } = useLang()
  const { theme, toggle } = useTheme()
  return (
    <div className="flex items-center gap-2">
      <div className="flex overflow-hidden rounded-lg border border-stone-300 text-xs font-semibold dark:border-stone-700" role="group" aria-label={t('language')}>
        {(['en', 'ur'] as const).map((l) => (
          <button
            key={l}
            onClick={() => setLang(l)}
            aria-pressed={lang === l}
            className={'px-2.5 py-1.5 ' + (lang === l ? 'bg-brand-700 text-white' : 'bg-white text-stone-600 hover:bg-stone-100 dark:bg-stone-900 dark:text-stone-300 dark:hover:bg-stone-800')}
          >
            {l === 'en' ? 'English' : 'Roman Urdu'}
          </button>
        ))}
      </div>
      <button className="btn !px-2" onClick={toggle} aria-label={theme === 'dark' ? t('theme_light') : t('theme_dark')} title={theme === 'dark' ? t('theme_light') : t('theme_dark')}>
        {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </div>
  )
}

function NavList({ onNav }: { onNav?: () => void }) {
  const { t } = useLang()
  return (
    <nav className="space-y-0.5" aria-label="Main">
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.to === '/'}
          onClick={onNav}
          className={({ isActive }) =>
            'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ' +
            (isActive ? 'bg-brand-700 text-white' : 'text-stone-600 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-stone-800')
          }
        >
          <n.icon size={17} /> {t(n.key)}
        </NavLink>
      ))}
    </nav>
  )
}

function Brand() {
  const { t } = useLang()
  return (
    <div className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <div className="leading-tight">
        <div className="font-bold tracking-tight">{t('appName')}</div>
        <div className="text-[11px] text-stone-500">{t('appTag')}</div>
      </div>
    </div>
  )
}

function Shell() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const { t } = useLang()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])
  const wide = loc.pathname.startsWith('/lab') || loc.pathname.startsWith('/exam')
  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-stone-200 bg-stone-100/70 p-4 lg:flex dark:border-line dark:bg-[#12141a]">
        <Brand />
        <div className="mt-6 flex-1">
          <NavList />
        </div>
        <Controls />
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200 bg-paper/95 px-4 py-2.5 backdrop-blur lg:hidden dark:border-line dark:bg-night/95">
        <Brand />
        <button className="btn !px-2" onClick={() => setOpen(true)} aria-label={t('menu')}>
          <Menu size={18} />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute top-0 right-0 flex h-full w-72 flex-col gap-4 bg-paper p-4 dark:bg-night">
            <div className="flex items-center justify-between">
              <Brand />
              <button className="btn !px-2" onClick={() => setOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <NavList onNav={() => setOpen(false)} />
            <Controls />
          </div>
        </div>
      )}
      <main className={'min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 ' + (wide ? '' : 'mx-auto max-w-6xl')}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/learn/:slug" element={<ModulePage />} />
          <Route path="/learn/:slug/:lessonId" element={<ModulePage />} />
          <Route path="/lab" element={<Lab />} />
          <Route path="/playground" element={<Playground />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/practice/:id" element={<ExercisePage />} />
          <Route path="/exam" element={<Exam />} />
          <Route path="/reference" element={<Reference />} />
          <Route path="/revision" element={<Revision />} />
          <Route path="*" element={<Dashboard />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <LangProvider>
      <ProgressProvider>
        <BrowserRouter>
          <Shell />
        </BrowserRouter>
      </ProgressProvider>
    </LangProvider>
  )
}
