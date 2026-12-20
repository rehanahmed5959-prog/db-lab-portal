import { useState } from 'react'
import { ChevronDown, ChevronRight, Eye, KeyRound, Link2, Table2 } from 'lucide-react'
import type { TableInfo } from '../lib/db'
import { useLang } from '../lib/i18n'

const BOX_W = 210
const HEAD = 28
const ROW = 19

export function ERDiagram({ tables, layout, width, height }: { tables: TableInfo[]; layout: Record<string, { x: number; y: number }>; width: number; height: number }) {
  const base = tables.filter((t) => t.kind === 'table')
  const pos: Record<string, { x: number; y: number }> = {}
  let extraX = 20
  let extraY = height + 20
  let maxY = height
  for (const t of base) {
    if (layout[t.name]) pos[t.name] = layout[t.name]
    else {
      pos[t.name] = { x: extraX, y: extraY }
      extraX += BOX_W + 30
      if (extraX + BOX_W > width) {
        extraX = 20
        extraY += 220
      }
    }
    maxY = Math.max(maxY, pos[t.name].y + HEAD + t.columns.length * ROW + 20)
  }
  const links: { d: string; key: string; label: string }[] = []
  for (const t of base) {
    t.columns.forEach((c, ci) => {
      if (!c.fk || !pos[c.fk.table]) return
      const target = base.find((x) => x.name === c.fk!.table)
      if (!target) return
      const ti = Math.max(0, target.columns.findIndex((x) => x.name === c.fk!.column))
      const a = pos[t.name]
      const b = pos[target.name]
      const ay = a.y + HEAD + ci * ROW + ROW / 2
      const by = b.y + HEAD + ti * ROW + ROW / 2
      let d: string
      if (t.name === target.name) {
        const x = a.x + BOX_W
        d = `M${x},${ay} C${x + 50},${ay} ${x + 50},${by} ${x},${by}`
      } else {
        const fromRight = a.x + BOX_W / 2 < b.x + BOX_W / 2
        const ax = fromRight ? a.x + BOX_W : a.x
        const bx = fromRight ? b.x : b.x + BOX_W
        const dx = Math.max(40, Math.abs(bx - ax) / 2)
        d = `M${ax},${ay} C${ax + (fromRight ? dx : -dx)},${ay} ${bx + (fromRight ? -dx : dx)},${by} ${bx},${by}`
      }
      links.push({ d, key: `${t.name}.${c.name}`, label: `${t.name}.${c.name} → ${target.name}.${c.fk.column} (ON DELETE ${c.fk.onDelete})` })
    })
  }
  return (
    <div className="overflow-auto rounded-lg border border-stone-200 bg-[radial-gradient(circle,#d6d3d1_1px,transparent_1px)] [background-size:16px_16px] dark:border-stone-700 dark:bg-[radial-gradient(circle,#2a2e36_1px,transparent_1px)]">
      <svg width={width} height={maxY} role="img" aria-label="Entity relationship diagram" className="min-w-full">
        <defs>
          <marker id="crow" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
            <path d="M0,6 L11,6 M11,1 L11,11" stroke="#14b8a6" strokeWidth="1.5" fill="none" />
          </marker>
          <marker id="many" viewBox="0 0 12 12" refX="1" refY="6" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
            <path d="M11,6 L1,1 M11,6 L1,11 M11,6 L1,6" stroke="#14b8a6" strokeWidth="1.5" fill="none" />
          </marker>
        </defs>
        {links.map((l) => (
          <path key={l.key} d={l.d} fill="none" stroke="#14b8a6" strokeWidth={1.6} markerStart="url(#many)" markerEnd="url(#crow)" opacity={0.85}>
            <title>{l.label}</title>
          </path>
        ))}
        {base.map((t) => {
          const p = pos[t.name]
          const h = HEAD + t.columns.length * ROW + 6
          return (
            <g key={t.name} transform={`translate(${p.x},${p.y})`}>
              <rect width={BOX_W} height={h} rx={8} className="fill-white stroke-stone-300 dark:fill-[#1b1e25] dark:stroke-stone-600" />
              <rect width={BOX_W} height={HEAD} rx={8} className="fill-brand-700" />
              <rect y={HEAD - 8} width={BOX_W} height={8} className="fill-brand-700" />
              <text x={10} y={19} className="fill-white font-mono text-[13px] font-semibold">
                {t.name}
              </text>
              <text x={BOX_W - 8} y={19} textAnchor="end" className="fill-brand-100 font-mono text-[10px]">
                {t.rowCount ?? ''} rows
              </text>
              {t.columns.map((c, i) => (
                <g key={c.name} transform={`translate(0,${HEAD + i * ROW})`}>
                  <text x={10} y={14} className={'font-mono text-[11.5px] ' + (c.pk ? 'fill-amber-600 font-semibold dark:fill-amber-400' : c.fk ? 'fill-brand-700 dark:fill-brand-300' : 'fill-stone-700 dark:fill-stone-300')}>
                    {c.pk ? '🔑 ' : c.fk ? '↗ ' : '   '}
                    {c.name}
                  </text>
                  <text x={BOX_W - 8} y={14} textAnchor="end" className="fill-stone-400 font-mono text-[10px]">
                    {c.type.replace('character varying', 'varchar').replace('numeric', 'num').replace('integer', 'int').replace('timestamp without time zone', 'timestamp')}
                  </text>
                </g>
              ))}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function SchemaExplorer({ tables, onPick, dense = false }: { tables: TableInfo[]; onPick?: (sql: string) => void; dense?: boolean }) {
  const { t } = useLang()
  const [open, setOpen] = useState<Record<string, boolean>>({})
  return (
    <div className={'space-y-0.5 text-sm ' + (dense ? '' : '')}>
      {tables.map((tb) => (
        <div key={tb.name}>
          <div className="group flex items-center gap-1 rounded px-1.5 py-1 hover:bg-stone-800/60">
            <button className="flex flex-1 items-center gap-1.5 text-left" onClick={() => setOpen((o) => ({ ...o, [tb.name]: !o[tb.name] }))} aria-expanded={!!open[tb.name]}>
              {open[tb.name] ? <ChevronDown size={13} className="text-stone-500" /> : <ChevronRight size={13} className="text-stone-500" />}
              {tb.kind === 'view' ? <Eye size={13} className="text-violet-400" /> : <Table2 size={13} className="text-brand-400" />}
              <span className="font-mono text-[13px] text-stone-200">{tb.name}</span>
              {tb.rowCount != null && <span className="text-[11px] text-stone-500">{tb.rowCount}</span>}
            </button>
            {onPick && (
              <button className="hidden rounded px-1.5 text-[11px] text-brand-300 hover:bg-stone-700 group-hover:block focus:block" onClick={() => onPick(`SELECT * FROM ${tb.name} LIMIT 50;`)} title={t('view_rows')}>
                {t('view_rows')}
              </button>
            )}
          </div>
          {open[tb.name] && (
            <div className="mb-1 ml-6 space-y-0.5 border-l border-stone-700 pl-2">
              {tb.columns.map((c) => (
                <div key={c.name} className="flex items-center gap-1.5 font-mono text-[12px]">
                  {c.pk ? <KeyRound size={11} className="text-amber-400" /> : c.fk ? <Link2 size={11} className="text-brand-400" /> : <span className="w-[11px]" />}
                  <span className="text-stone-200">{c.name}</span>
                  <span className="text-stone-500">{c.type}</span>
                  {!c.nullable && !c.pk && <span className="text-[10px] text-rose-300/80">NOT NULL</span>}
                  {c.unique && <span className="text-[10px] text-sky-300/80">UNIQUE</span>}
                  {c.fk && (
                    <span className="text-[10px] text-brand-300/80" title={`ON DELETE ${c.fk.onDelete}`}>
                      → {c.fk.table}.{c.fk.column}
                    </span>
                  )}
                </div>
              ))}
              {tb.checks.map((ch, i) => (
                <div key={i} className="font-mono text-[11px] text-stone-400">
                  {ch}
                </div>
              ))}
              {tb.viewDef && <pre className="mt-1 overflow-x-auto font-mono text-[11px] whitespace-pre-wrap text-violet-300/80">{tb.viewDef.trim()}</pre>}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
