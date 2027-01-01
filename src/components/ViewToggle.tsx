import { useT } from '../i18n'

export type View = 'edit' | 'preview'

// Hanya tampil di layar kecil: pindah antara form dan pratinjau
export default function ViewToggle({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const t = useT()
  return (
    <div className="mb-3 grid grid-cols-2 rounded-full bg-white p-1 shadow-sm lg:hidden">
      {(['edit', 'preview'] as const).map((v) => (
        <button key={v} type="button" onClick={() => onChange(v)}
          className={`rounded-full py-2 text-sm ${view === v ? 'bg-slate-900 font-semibold text-white' : 'text-slate-500'}`}>
          {v === 'edit' ? t('Isi data', 'Edit') : t('Pratinjau', 'Preview')}
        </button>
      ))}
    </div>
  )
}
