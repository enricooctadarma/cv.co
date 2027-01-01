import { useState } from 'react'
import { useT } from '../i18n'
import { useStyleStore, type Align, type Family, type Part, type TextStyle } from '../store/useStyleStore'

const select = 'border border-slate-200 bg-white px-3 py-1.5 text-sm'
const aligns: [Align, string, string, string][] = [
  ['left', 'M4 6h16M4 10h10M4 14h16M4 18h10', 'Rata kiri', 'Align left'],
  ['center', 'M4 6h16M7 10h10M4 14h16M7 18h10', 'Rata tengah', 'Center'],
  ['right', 'M4 6h16M10 10h10M4 14h16M10 18h10', 'Rata kanan', 'Align right'],
  ['justify', 'M4 6h16M4 10h16M4 14h16M4 18h16', 'Rata kanan-kiri', 'Justify'],
]

export default function StyleBar({ parts, defaults = {} }: { parts: Part[]; defaults?: Partial<Record<Part, TextStyle>> }) {
  const t = useT()
  const [chosen, setPart] = useState<Part>(parts[0])
  const part = parts.includes(chosen) ? chosen : parts[0]
  const { parts: styles, update, reset } = useStyleStore()
  const value = { ...defaults[part], ...styles[part] }
  const names: Record<Part, string> = {
    name: t('Nama', 'Name'), heading: t('Judul bagian', 'Headings'), body: t('Isi', 'Body'), letter: t('Isi surat', 'Letter'),
  }
  const button = (active?: boolean) =>
    `grid h-8 min-w-8 place-items-center px-2 text-sm ${active ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`
  const toggles = [
    ['bold', 'B', 'font-bold', t('Tebal', 'Bold')],
    ['italic', 'I', 'italic font-serif', t('Miring', 'Italic')],
    ['underline', 'U', 'underline', t('Garis bawah', 'Underline')],
    ['upper', 'AA', '', t('Huruf besar semua', 'All caps')],
  ] as const

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {parts.length > 1 && (
          <select aria-label={t('Bagian', 'Part')} value={part} onChange={(e) => setPart(e.target.value as Part)} className={`${select} font-semibold`}>
            {parts.map((p) => <option key={p} value={p}>{names[p]}</option>)}
          </select>
        )}
        <select aria-label="Font" value={value.font ?? ''} onChange={(e) => update(part, { font: (e.target.value || undefined) as Family | undefined })} className={select}>
          <option value="">{t('Font bawaan', 'Default font')}</option>
          <option value="Helvetica">Helvetica</option>
          <option value="Times">Times</option>
          <option value="Courier">Courier</option>
        </select>
        <select aria-label={t('Ukuran', 'Size')} value={value.size ?? ''} onChange={(e) => update(part, { size: Number(e.target.value) || undefined })} className={select}>
          <option value="">{t('Ukuran', 'Size')}</option>
          {[8, 9, 9.5, 10, 10.5, 11, 12, 13, 14, 16, 18, 20, 22, 24, 28, 32].map((n) => <option key={n} value={n}>{n} pt</option>)}
        </select>
        <select aria-label={t('Jarak baris', 'Line spacing')} value={value.lineHeight ?? ''} onChange={(e) => update(part, { lineHeight: Number(e.target.value) || undefined })} className={select}>
          <option value="">{t('Jarak', 'Spacing')}</option>
          {[1, 1.15, 1.3, 1.5, 1.75, 2].map((n) => <option key={n} value={n}>{n}×</option>)}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {toggles.map(([key, text, look, title]) => (
          <button key={key} type="button" title={title} aria-label={title} aria-pressed={!!value[key]}
            onClick={() => update(part, { [key]: !value[key] })} className={`${button(value[key])} ${look}`}>{text}</button>
        ))}
        <span className="mx-1 h-6 w-px bg-slate-200" />
        {aligns.map(([align, path, id, en]) => (
          <button key={align} type="button" title={t(id, en)} aria-label={t(id, en)} aria-pressed={value.align === align}
            onClick={() => update(part, { align: styles[part]?.align === align ? undefined : align })} className={button(value.align === align)}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={path} /></svg>
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-slate-200" />
        <input type="color" title={t('Warna teks', 'Text color')} aria-label={t('Warna teks', 'Text color')} value={value.color ?? '#000000'}
          onChange={(e) => update(part, { color: e.target.value })} className="h-8 w-10 cursor-pointer border" />
        <button type="button" onClick={() => reset(part)} className="ml-auto px-2 py-1 text-xs text-slate-500 hover:bg-slate-100">Reset</button>
      </div>
    </div>
  )
}
