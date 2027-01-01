import { useT } from '../i18n'
import type { Template } from '../pdf/CvDocument'

const bar = (look: string) => <div className={`h-0.5 rounded ${look}`} />
const lines = <div className="space-y-0.5">{bar('bg-slate-300')}{bar('w-5/6 bg-slate-300')}</div>

function Thumb({ id }: { id: Template }) {
  if (id === 'modern') {
    return (
      <div className="flex h-full">
        <div className="w-1/3 space-y-1 bg-teal-100 p-1"><div className="mx-auto h-4 w-3 bg-slate-400" />{lines}</div>
        <div className="flex-1 space-y-1 p-1">{bar('w-3/4 bg-teal-700')}{lines}{bar('w-1/2 bg-teal-700')}{lines}</div>
      </div>
    )
  }
  const center = id === 'resume' ? 'mx-auto' : ''
  return (
    <div className="space-y-1 p-1.5">
      {bar(`w-2/3 bg-slate-800 ${center}`)}
      {bar(`w-5/6 bg-slate-300 ${center}`)}
      {[1, 2, 3].map((n) => (
        <div key={n} className="space-y-0.5">
          {bar(`w-1/2 ${id === 'ats' ? 'bg-teal-700' : 'bg-slate-800'}`)}
          {id === 'resume' && <div className="h-px bg-slate-500" />}
          {lines}
        </div>
      ))}
    </div>
  )
}

export default function TemplatePicker({ value, onChange }: { value: Template; onChange: (v: Template) => void }) {
  const t = useT()
  const options: [Template, string][] = [['resume', 'Resume'], ['modern', 'Modern'], ['ats', 'ATS']]

  return (
    <div role="group" aria-label={t('Pilih template', 'Choose template')} className="flex gap-2">
      {options.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className="text-center text-xs">
          <div aria-hidden className={`h-20 w-14 overflow-hidden rounded-md border-2 bg-white ${value === id ? 'border-teal-700' : 'border-slate-200'}`}>
            <Thumb id={id} />
          </div>
          <span className={value === id ? 'font-bold text-teal-700' : 'text-slate-500'}>{name}</span>
        </button>
      ))}
    </div>
  )
}