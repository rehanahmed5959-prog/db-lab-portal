import { useEffect, useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { ALL_EXERCISES } from '../data/modules'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import ExerciseRunner from '../components/ExerciseRunner'

export default function ExercisePage() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const { t } = useLang()
  const { p, setLast } = useProgress()
  const ex = ALL_EXERCISES.find((e) => e.id === id)
  const mod = sp.get('m')
  const lvl = sp.get('l')
  const typ = sp.get('t')
  const st = sp.get('s')
  const list = useMemo(
    () => ALL_EXERCISES.filter((e) => e.id === id || ((!mod || String(e.module) === mod) && (!lvl || String(e.level) === lvl) && (!typ || e.type === typ) && (!st || (st === 'solved' ? p.exercises[e.id]?.solved : !p.exercises[e.id]?.solved)))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, mod, lvl, typ, st],
  )
  useEffect(() => {
    if (ex) setLast(`/practice/${ex.id}`, `Practice · ${ex.title.en}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex?.id])
  if (!ex) return <div>Not found. <Link to="/practice">Back</Link></div>
  const i = list.findIndex((e) => e.id === ex.id)
  const q = sp.toString() ? `?${sp.toString()}` : ''
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link to={`/practice${q}`} className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-brand-700">
        <ArrowLeft size={14} /> {t('nav_practice')}
      </Link>
      <ExerciseRunner ex={ex} />
      <div className="flex justify-between border-t border-stone-200 pt-4 dark:border-stone-700">
        {i > 0 ? <Link className="btn" to={`/practice/${list[i - 1].id}${q}`}><ArrowLeft size={14} /> {t('prev_lesson')}</Link> : <span />}
        {i < list.length - 1 && <Link className="btn btn-primary" to={`/practice/${list[i + 1].id}${q}`}>{t('next_lesson').split(' ')[0]} <ArrowRight size={14} /></Link>}
      </div>
    </div>
  )
}
