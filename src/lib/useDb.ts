import { useCallback, useEffect, useState } from 'react'
import type { PGlite } from '@electric-sql/pglite'
import type { DatasetId } from '../data/datasets'
import { freshDb, introspect, runScript, type ScriptResult, type TableInfo } from './db'

// One long-lived lab session per dataset; survives page navigation (not a browser refresh).
const sessions = new Map<DatasetId, Promise<PGlite>>()
const listeners = new Set<() => void>()

function session(ds: DatasetId) {
  let s = sessions.get(ds)
  if (!s) {
    s = freshDb(ds)
    s.catch(() => sessions.delete(ds))
    sessions.set(ds, s)
  }
  return s
}

export function useLabDb(ds: DatasetId) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [schema, setSchema] = useState<TableInfo[]>([])
  const [version, setVersion] = useState(0)

  const refreshSchema = useCallback(async () => {
    try {
      const db = await session(ds)
      setSchema(await introspect(db))
    } catch (e) {
      setError(String(e))
    }
  }, [ds])

  useEffect(() => {
    let alive = true
    setReady(false)
    session(ds)
      .then(async (db) => {
        if (!alive) return
        setSchema(await introspect(db))
        setReady(true)
      })
      .catch((e) => alive && setError(String(e)))
    const l = () => setVersion((v) => v + 1)
    listeners.add(l)
    return () => {
      alive = false
      listeners.delete(l)
    }
  }, [ds, version])

  const run = useCallback(
    async (sql: string, offset = 0): Promise<ScriptResult> => {
      const db = await session(ds)
      const r = await runScript(db, sql, offset)
      if (r.results.some((x) => x.ok && x.command && !['SELECT', 'EXPLAIN', 'SHOW'].includes(x.command))) {
        refreshSchema()
      }
      return r
    },
    [ds, refreshSchema],
  )

  const reset = useCallback(async () => {
    const old = sessions.get(ds)
    sessions.delete(ds)
    setReady(false)
    if (old) old.then((d) => d.close()).catch(() => {})
    await session(ds)
    listeners.forEach((l) => l())
  }, [ds])

  return { ready, error, schema, run, reset, refreshSchema }
}

/** Runs SQL in a throw-away copy of the dataset (used by lesson examples). */
export async function runIsolated(ds: DatasetId, sql: string): Promise<ScriptResult> {
  const db = await freshDb(ds)
  try {
    return await runScript(db, sql)
  } finally {
    db.close().catch(() => {})
  }
}
