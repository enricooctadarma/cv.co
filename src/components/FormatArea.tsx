import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useT } from '../i18n'

// Bungkus sebuah <textarea> agar teks yang diblok bisa ditebalkan, dimiringkan, atau digarisbawahi
export default function FormatArea({ children }: { children: ReactNode }) {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)

  const format = (mark: string) => {
    const area = box.current?.querySelector('textarea')
    if (!area || area.selectionStart === area.selectionEnd) return
    const start = area.selectionStart
    const selected = area.value.slice(start, area.selectionEnd)
    // Tanda diterapkan per baris karena tiap baris jadi satu poin
    const result = selected.split('\n').map((line) => {
      const [, lead, core, trail] = /^(\s*)(.*?)(\s*)$/.exec(line)!
      if (!core) return line
      const wrapped = core.startsWith(mark) && core.endsWith(mark) && core.length > mark.length * 2
        && !(mark === '*' && core.startsWith('**') && !core.startsWith('***'))
      return lead + (wrapped ? core.slice(mark.length, -mark.length) : mark + core + mark) + trail
    }).join('\n')
    area.focus()
    document.execCommand('insertText', false, result) // tetap bisa Ctrl+Z
    area.setSelectionRange(start, start + result.length)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const mark = ({ b: '**', i: '*', u: '__' } as Record<string, string>)[e.key.toLowerCase()]
    if (!(e.ctrlKey || e.metaKey) || !mark) return
    e.preventDefault()
    format(mark)
  }

  return (
    <div ref={box} onKeyDown={onKeyDown}>
      <div className="mt-1.5 flex gap-1">
        {[['**', 'B', 'font-bold', t('Tebal', 'Bold')], ['*', 'I', 'italic font-serif', t('Miring', 'Italic')], ['__', 'U', 'underline', t('Garis bawah', 'Underline')]].map(([mark, text, look, title]) => (
          <button key={mark} type="button" title={title} aria-label={title} onMouseDown={(e) => e.preventDefault()} onClick={() => format(mark)}
            className={`h-7 w-8 bg-slate-100 text-sm text-slate-700 hover:bg-slate-200 ${look}`}>{text}</button>
        ))}
      </div>
      {children}
    </div>
  )
}
