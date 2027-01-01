import { useState } from 'react'
import { useT } from '../i18n'
import { fontNames } from '../pdf/fonts'
import { defaultStyles, usePrefs, type Line, type Part, type TextStyle } from '../store/usePrefs'

const select = 'border border-slate-200 bg-white px-3 py-1.5 text-sm'

export default function StylePanel() {
  const t = useT()
  const { styles, line, set } = usePrefs()
  const [part, setPart] = useState<Part>('name')
  const value = styles[part]
  const update = (change: Partial<TextStyle>) => set({ styles: { ...styles, [part]: { ...value, ...change } } })
  const parts: [Part, string][] = [['name', t('Nama', 'Name')], ['heading', t('Judul bagian', 'Section title')], ['subtitle', t('Subjudul (instansi)', 'Subtitle')], ['body', t('Isi', 'Body')]]
  const toggles = [['bold', 'B', 'font-bold'], ['italic', 'I', 'italic'], ['upper', 'AA', '']] as const

  return (
    <details className="rounded-xl border border-slate-200 bg-white p-3">
      <summary className="cursor-pointer text-sm font-bold">{t('Gaya teks', 'Text style')}</summary>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select value={part} onChange={(e) => setPart(e.target.value as Part)} className={`${select} font-bold`}>
          {parts.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </select>
        <select aria-label="Font" value={value.font} onChange={(e) => update({ font: e.target.value })} className={select}>
          {Object.entries(fontNames).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </select>
        <select aria-label={t('Ukuran', 'Size')} value={value.size} onChange={(e) => update({ size: Number(e.target.value) })} className={select}>
          {[8, 9, 9.5, 10, 10.5, 11, 12, 13, 14, 16, 18, 20, 21, 24, 28, 32].map((n) => <option key={n} value={n}>{n} pt</option>)}
        </select>
        {toggles.map(([key, text, look]) => (
          <button key={key} type="button" aria-pressed={value[key]} onClick={() => update({ [key]: !value[key] })}
            className={`h-8 w-9 text-sm ${look} ${value[key] ? 'bg-teal-700 text-white' : 'bg-slate-100'}`}>{text}</button>
        ))}
        <input type="color" aria-label={t('Warna', 'Color')} value={value.color} onChange={(e) => update({ color: e.target.value })} className="h-8 w-10" />
        <select aria-label={t('Garis judul', 'Title line')} value={line} onChange={(e) => set({ line: e.target.value as Line })} className={select}>
          <option value="solid">{t('Garis tipis', 'Thin line')}</option>
          <option value="thick">{t('Garis tebal', 'Thick line')}</option>
          <option value="double">{t('Garis ganda', 'Double line')}</option>
          <option value="dashed">{t('Putus-putus', 'Dashed')}</option>
          <option value="dotted">{t('Titik-titik', 'Dotted')}</option>
          <option value="none">{t('Tanpa garis', 'No line')}</option>
        </select>
        <button type="button" onClick={() => set({ styles: defaultStyles })} className="px-2 text-xs text-slate-500">Reset</button>
      </div>
    </details>
  )
}