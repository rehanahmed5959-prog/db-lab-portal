import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Circle, XCircle } from 'lucide-react'
import { ALL_EXERCISES, MODULES } from '../data/modules'
import { useLang, type UiKey } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { ExMeta } from '../components/ExerciseRunner'

const TYPES = ['write', 'fix', 'complete', 'predict', 'explain', 'build'] as const

export default function Practice() {
  const { t, tr } = useLang()
  const { p } = useProgress()
  const [sp, setSp] = useSearchParams()
  const mod = sp.get('m') ?? ''
  const lvl = sp.get('l') ?? ''
  const typ = sp.get('t') ?? ''
  const st = sp.get('s') ?? ''
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp)
    if (v) n.set(k, v)
    else n.delete(k)
    setSp(n, { replace: true })
  }
  const list = useMemo(
    () =>
      ALL_EXERCISES.filter((e) => (!mod || String(e.module) === mod) && (!lvl || String(e.level) === lvl) && (!typ || e.type === typ) && (!st || (st === 'solved' ? p.exercises[e.id]?.solved : !p.exercises[e.id]?.solved))),
    [mod, lvl, typ, st, p.exercises],
  )
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{t('nav_practice')}</h1>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {tr({ en: `${ALL_EXERCISES.length} exercises. Your SQL runs on a fresh copy of the dataset and its RESULT is compared with the model solution — any correct query is accepted, not just one exact text.`, ur: `${ALL_EXERCISES.length} exercises. Aap ki SQL dataset ki nayi copy par chalti hai aur us ka RESULT model solution se compare hota hai — koi bhi sahi query qubool hai, sirf ek khaas text nahi.` })}
        </p>
      </header>
      <div className="card flex flex-wrap gap-3 p-3">
        <label className="text-sm">
          <span className="label mr-1">{t('filter_module')}</span>
          <select className="input" value={mod} onChange={(e) => set('m', e.target.value)}>
            <option value="">{t('all')}</option>
            {MODULES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id}. {tr(m.title)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="label mr-1">{t('filter_level')}</span>
          <select className="input" value={lvl} onChange={(e) => set('l', e.target.value)}>
            <option value="">{t('all')}</option>
            {[1, 2, 3, 4, 5].map((l) => (
              <option key={l} value={l}>
                {t(`level_${l}` as UiKey)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="label mr-1">{t('filter_type')}</span>
          <select className="input" value={typ} onChange={(e) => set('t', e.target.value)}>
            <option value="">{t('all')}</option>
            {TYPES.map((x) => (
              <option key={x} value={x}>
                {t(`type_${x}` as UiKey)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="label mr-1">{t('filter_status')}</span>
          <select className="input" value={st} onChange={(e) => set('s', e.target.value)}>
            <option value="">{t('all')}</option>
            <option value="unsolved">{t('unsolved')}</option>
            <option value="solved">{t('solved')}</option>
          </select>
        </label>
        <span className="ml-auto self-center text-sm text-stone-500">{list.length}</span>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((e) => {
          const r = p.exercises[e.id]
          return (
            <li key={e.id}>
              <Link to={`/practice/${e.id}?${sp.toString()}`} className="card flex h-full gap-3 p-4 hover:shadow-md">
                {r?.solved ? <CheckCircle2 className="shrink-0 text-emerald-600" size={18} /> : r ? <XCircle className="shrink-0 text-rose-500" size={18} /> : <Circle className="shrink-0 text-stone-300" size={18} />}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="font-medium">{tr(e.title)}</div>
                  <ExMeta ex={e} />
                  {r && (
                    <div className="text-xs text-stone-500">
                      {r.attempts} {t('attempted').toLowerCase()} · {r.passes} {t('passed').toLowerCase()}
                    </div>
                  )}
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
