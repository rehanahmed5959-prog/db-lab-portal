import { useMemo, useRef } from 'react'
import CodeMirror, { EditorView, keymap, Prec, type ReactCodeMirrorRef } from '@uiw/react-codemirror'
import { sql, PostgreSQL } from '@codemirror/lang-sql'
import { oneDark } from '@codemirror/theme-one-dark'

export interface EditorHandle {
  getSelection: () => { text: string; from: number } | null
  focus: () => void
}

interface Props {
  value: string
  onChange: (v: string) => void
  onRun?: () => void
  schema?: Record<string, string[]>
  minHeight?: string
  maxHeight?: string
  height?: string
  readOnly?: boolean
  handleRef?: React.MutableRefObject<EditorHandle | null>
  ariaLabel?: string
}

export default function SqlEditor({ value, onChange, onRun, schema, minHeight = '160px', maxHeight, height, readOnly, handleRef, ariaLabel = 'SQL editor' }: Props) {
  const ref = useRef<ReactCodeMirrorRef>(null)
  const runRef = useRef(onRun)
  runRef.current = onRun
  const extensions = useMemo(
    () => [
      sql({ dialect: PostgreSQL, schema, upperCaseKeywords: true }),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
      Prec.highest(
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              runRef.current?.()
              return true
            },
          },
        ]),
      ),
    ],
    [schema, ariaLabel],
  )
  if (handleRef) {
    handleRef.current = {
      getSelection: () => {
        const v = ref.current?.view
        if (!v) return null
        const sel = v.state.selection.main
        if (sel.empty) return null
        return { text: v.state.sliceDoc(sel.from, sel.to), from: sel.from }
      },
      focus: () => ref.current?.view?.focus(),
    }
  }
  return (
    <div className="overflow-hidden rounded-lg border border-stone-800 bg-[#282c34]">
      <CodeMirror
        ref={ref}
        value={value}
        onChange={onChange}
        theme={oneDark}
        extensions={extensions}
        minHeight={minHeight}
        maxHeight={maxHeight}
        height={height}
        readOnly={readOnly}
        basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: true, autocompletion: true, bracketMatching: true, closeBrackets: true, indentOnInput: true }}
      />
    </div>
  )
}
