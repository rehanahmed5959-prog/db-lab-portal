import { Fragment, type ReactNode } from 'react'
import { Languages } from 'lucide-react'
import { useLang } from '../lib/i18n'
import type { T } from '../data/types'

function inline(s: string, key = 0): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = key
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(<Fragment key={i++}>{s.slice(last, m.index)}</Fragment>)
    const tok = m[0]
    if (tok.startsWith('**')) out.push(<strong key={i++}>{tok.slice(2, -2)}</strong>)
    else out.push(<code key={i++}>{tok.slice(1, -1)}</code>)
    last = m.index + tok.length
  }
  if (last < s.length) out.push(<Fragment key={i++}>{s.slice(last)}</Fragment>)
  return out
}

function paragraphs(text: string, keyBase: number): ReactNode[] {
  const out: ReactNode[] = []
  let k = keyBase
  for (const block of text.trim().split(/\n\s*\n/)) {
    if (!block.trim()) continue
    // a block may mix plain lines with "- " / "1. " list lines: group consecutive lines by kind
    let run: { kind: 'p' | 'ul' | 'ol'; lines: string[] } | null = null
    const flush = () => {
      if (!run) return
      const r = run
      if (r.kind === 'ul') out.push(<ul key={k++}>{r.lines.map((l, i) => <li key={i}>{inline(l.replace(/^\s*- /, ''))}</li>)}</ul>)
      else if (r.kind === 'ol') out.push(<ol key={k++}>{r.lines.map((l, i) => <li key={i}>{inline(l.replace(/^\s*\d+\. /, ''))}</li>)}</ol>)
      else out.push(<p key={k++}>{r.lines.map((l, i) => <Fragment key={i}>{i > 0 && <br />}{inline(l)}</Fragment>)}</p>)
      run = null
    }
    for (const line of block.split('\n')) {
      const kind = /^\s*- /.test(line) ? 'ul' : /^\s*\d+\. /.test(line) ? 'ol' : 'p'
      if (!run || run.kind !== kind) {
        flush()
        run = { kind, lines: [] }
      }
      run.lines.push(line)
    }
    flush()
  }
  return out
}

/** Tiny markdown: paragraphs, "- " bullets, "1. " numbered lists, **bold**, `code`, ``` fenced code ```. */
export function Md({ text, className = '' }: { text: string; className?: string }) {
  // odd segments are the contents of ``` fences
  const parts = text.split(/```[a-z]*\n?([\s\S]*?)```/)
  return (
    <div className={'prose-lesson ' + className}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <pre key={'c' + i} className="sql-code my-3 overflow-x-auto rounded-lg bg-[#1e2127] p-3 font-mono text-[13px] leading-relaxed text-stone-100">
            {part.replace(/\n$/, '')}
          </pre>
        ) : (
          <Fragment key={'t' + i}>{paragraphs(part, i * 1000)}</Fragment>
        ),
      )}
    </div>
  )
}

/** Bilingual text; flags clearly when a Roman Urdu translation is unavailable. */
export function Tx({ v, md = true, className = '' }: { v: T | undefined; md?: boolean; className?: string }) {
  const { tr, missing, t } = useLang()
  if (!v) return null
  const text = tr(v)
  return (
    <>
      {missing(v) && (
        <span className="mb-1 inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
          <Languages size={12} /> {t('ur_missing')}
        </span>
      )}
      {md ? <Md text={text} className={className} /> : <span className={className}>{text}</span>}
    </>
  )
}
