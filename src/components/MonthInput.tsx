import Select from './Select'
import { useState } from 'react'
import { useT } from '../i18n'

const select = 'w-full border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900'
const now = new Date().getFullYear()
const years = Array.from({ length: now + 7 - 1980 }, (_, i) => String(now + 6 - i))

export default function MonthInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useT()
  const lang = t('id-ID', 'en-US')
  const [[year, month], setParts] = useState(() => (/^\d{4}-\d{2}$/.test(value) ? value.split('-') : ['', '']))

  const change = (y: string, m: string) => {
    setParts([y, m])
    onChange(y && m ? `${y}-${m}` : '')
  }

  return (
    <div className="mt-1.5 grid grid-cols-2 gap-2">
      <Select aria-label={t('Bulan', 'Month')} value={month} onChange={(e) => change(year, e.target.value)} className={select}>
        <option value="">{t('Bulan', 'Month')}</option>
        {Array.from({ length: 12 }, (_, i) => (
          <option key={i} value={String(i + 1).padStart(2, '0')}>{new Date(2000, i).toLocaleDateString(lang, { month: 'long' })}</option>
        ))}
      </Select>
      <Select aria-label={t('Tahun', 'Year')} value={year} onChange={(e) => change(e.target.value, month)} className={select}>
        <option value="">{t('Tahun', 'Year')}</option>
        {years.map((y) => <option key={y}>{y}</option>)}
      </Select>
    </div>
  )
}