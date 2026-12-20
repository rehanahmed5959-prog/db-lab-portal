export interface Stmt {
  text: string
  /** 0-based character offset of the statement start inside the full script */
  start: number
}

/**
 * Splits a SQL script into individual statements on top-level semicolons.
 * Understands '..' strings (with '' escapes), E'..' strings (backslash escapes),
 * "quoted identifiers", -- line comments, /* block comments *\/ and $tag$ dollar quotes.
 * Statements that contain only whitespace/comments are dropped.
 */
export function splitSql(sql: string): Stmt[] {
  const out: Stmt[] = []
  let i = 0
  let stmtStart = 0
  const n = sql.length
  const push = (end: number) => {
    const raw = sql.slice(stmtStart, end)
    if (hasCode(raw)) {
      const lead = raw.length - raw.trimStart().length
      out.push({ text: raw.trim(), start: stmtStart + lead })
    }
  }
  while (i < n) {
    const c = sql[i]
    const next = sql[i + 1]
    if (c === '-' && next === '-') {
      while (i < n && sql[i] !== '\n') i++
      continue
    }
    if (c === '/' && next === '*') {
      let depth = 1
      i += 2
      while (i < n && depth > 0) {
        if (sql[i] === '/' && sql[i + 1] === '*') { depth++; i += 2; continue }
        if (sql[i] === '*' && sql[i + 1] === '/') { depth--; i += 2; continue }
        i++
      }
      continue
    }
    if (c === "'") {
      const escaped = i > 0 && (sql[i - 1] === 'E' || sql[i - 1] === 'e') && !/[A-Za-z0-9_]/.test(sql[i - 2] ?? '')
      i++
      while (i < n) {
        if (escaped && sql[i] === '\\') { i += 2; continue }
        if (sql[i] === "'") {
          if (sql[i + 1] === "'") { i += 2; continue }
          break
        }
        i++
      }
      i++
      continue
    }
    if (c === '"') {
      i++
      while (i < n) {
        if (sql[i] === '"') {
          if (sql[i + 1] === '"') { i += 2; continue }
          break
        }
        i++
      }
      i++
      continue
    }
    if (c === '$') {
      const m = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i))
      if (m && !/[A-Za-z0-9_]/.test(sql[i - 1] ?? '')) {
        const tag = m[0]
        const close = sql.indexOf(tag, i + tag.length)
        i = close === -1 ? n : close + tag.length
        continue
      }
    }
    if (c === ';') {
      push(i)
      stmtStart = i + 1
    }
    i++
  }
  push(n)
  return out
}

/** true if the text contains anything other than whitespace and comments */
export function hasCode(s: string): boolean {
  const stripped = s.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
  return stripped.trim().length > 0
}

/** Removes comments so keyword detection is not fooled by commented-out code. */
export function stripComments(s: string): string {
  return s.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')
}

/** Converts a 0-based offset into a 1-based line/column. */
export function lineCol(text: string, offset: number): { line: number; col: number } {
  const before = text.slice(0, offset)
  const lines = before.split('\n')
  return { line: lines.length, col: lines[lines.length - 1].length + 1 }
}
