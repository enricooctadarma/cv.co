import { toast } from './Feedback'
import Select from './Select'
import { useState } from 'react'
import { useT } from '../i18n'
import { fontNames } from '../pdf/fonts'
import { defaultSimple, defaultStyles, usePrefs, type Line, type Part, type Simple, type Target, type TextStyle } from '../store/usePrefs'

const select = 'border border-slate-200 bg-white px-3 py-1.5 text-sm'

function SimplePanel({ target }: { target: Target }) {
  const t = useT()
  const { simple, set } = usePrefs()
  const value = { ...defaultSimple[target], ...simple[target] }
  const update = (change: Partial<Simple>) => set({ simple: { ...simple, [target]: { ...value, ...change } } })
  const colorName = target === 'letter' ? t('Warna teks', 'Text color') : t('Warna judul', 'Heading color')

  return (
    <details className="rounded-xl border border-slate-200 bg-white p-3">
      <summary className="cursor-pointer text-sm font-bold">{t('Gaya teks', 'Text style')}</summary>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Select aria-label="Font" value={value.font} onChange={(e) => update({ font: e.target.value })} className={select}>
          <option value="">{t('Font bawaan', 'Default font')}</option>
          {Object.entries(fontNames).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </Select>
        <Select aria-label={t('Ukuran', 'Size')} value={value.size} onChange={(e) => update({ size: Number(e.target.value) })} className={select}>
          <option value={0}>{t('Ukuran bawaan', 'Default size')}</option>
          {[9, 9.5, 10, 10.5, 11, 11.5, 12].map((n) => <option key={n} value={n}>{n} pt</option>)}
        </Select>
        <label className="flex items-center gap-2 text-xs text-slate-500">
          {colorName}
          <input type="color" value={value.color || (target === 'letter' ? '#000000' : '#115e59')} onChange={(e) => update({ color: e.target.value })} className="h-8 w-10" />
        </label>
        <button type="button" onClick={() => { update(defaultSimple[target]); toast(t('Tampilan direset', 'Appearance reset')) }} className="px-2 text-xs text-slate-500">Reset</button>
      </div>
    </details>
  )
}

export default function StylePanel({ target }: { target: Target | 'resume' }) {
  return target === 'resume' ? <ResumePanel /> : <SimplePanel key={target} target={target} />
}

function ResumePanel() {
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
        <Select value={part} onChange={(e) => setPart(e.target.value as Part)} className={`${select} font-bold`}>
          {parts.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </Select>
        <Select aria-label="Font" value={value.font} onChange={(e) => update({ font: e.target.value })} className={select}>
          {Object.entries(fontNames).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </Select>
        <Select aria-label={t('Ukuran', 'Size')} value={value.size} onChange={(e) => update({ size: Number(e.target.value) })} className={select}>
          {[8, 9, 9.5, 10, 10.5, 11, 12, 13, 14, 16, 18, 20, 21, 24, 28, 32].map((n) => <option key={n} value={n}>{n} pt</option>)}
        </Select>
        {toggles.map(([key, text, look]) => (
          <button key={key} type="button" aria-pressed={value[key]} onClick={() => update({ [key]: !value[key] })}
            className={`h-8 w-9 text-sm ${look} ${value[key] ? 'bg-teal-700 text-white' : 'bg-slate-100'}`}>{text}</button>
        ))}
        <input type="color" aria-label={t('Warna', 'Color')} value={value.color} onChange={(e) => update({ color: e.target.value })} className="h-8 w-10" />
        <Select aria-label={t('Garis judul', 'Title line')} value={line} onChange={(e) => set({ line: e.target.value as Line })} className={select}>
          <option value="solid">{t('Garis tipis', 'Thin line')}</option>
          <option value="thick">{t('Garis tebal', 'Thick line')}</option>
          <option value="double">{t('Garis ganda', 'Double line')}</option>
          <option value="dashed">{t('Putus-putus', 'Dashed')}</option>
          <option value="dotted">{t('Titik-titik', 'Dotted')}</option>
          <option value="none">{t('Tanpa garis', 'No line')}</option>
        </Select>
        <button type="button" onClick={() => { set({ styles: defaultStyles }); toast(t('Tampilan direset', 'Appearance reset')) }} className="px-2 text-xs text-slate-500">Reset</button>
      </div>
    </details>
  )
}