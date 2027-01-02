import type { ReactNode } from 'react'

export const card = 'rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-sm'
export const field = 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm'
export const button = 'whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium disabled:opacity-40'
export const primary = 'rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40'
export const rupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`
export const date = (n: number) => (n ? new Date(n).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-')

const tones: Record<string, string> = {
  paid: 'text-emerald-600', selesai: 'text-emerald-600', Beres: 'text-emerald-600', Aktif: 'text-emerald-600',
  pending: 'text-amber-600', diproses: 'text-amber-600',
  failed: 'text-red-600', baru: 'text-red-600', Diblokir: 'text-red-600',
}

export const Badge = ({ text }: { text: string }) => (
  <span className={`whitespace-nowrap rounded-full border border-slate-200 px-2.5 py-0.5 text-xs font-bold ${tones[text] ?? 'text-slate-600'}`}>{text}</span>
)

export function Segmented<T extends string>({ options, value, onChange }: { options: readonly (readonly [T, string])[]; value: T | ''; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-200 p-1">
      {options.map(([id, text]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${value === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
          {text}
        </button>
      ))}
    </div>
  )
}

export const Note = ({ children }: { children: ReactNode }) => (
  <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{children}</p>
)