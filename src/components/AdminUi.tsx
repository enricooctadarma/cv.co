import { useState, type ReactNode } from 'react'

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

export const panel = 'overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm shadow-sm'
export const line = 'border-t border-slate-100 px-4 py-3 first:border-t-0'

// Potong daftar per halaman. Filter berubah (key berubah) = kembali ke halaman 1.
export function usePaged<T>(items: T[], key: string, size = 10) {
  const [state, setState] = useState({ key, page: 1 })
  const pages = Math.max(1, Math.ceil(items.length / size))
  const page = Math.min(state.key === key ? state.page : 1, pages)
  return {
    shown: items.slice((page - 1) * size, page * size),
    page, pages, total: items.length,
    setPage: (next: number) => setState({ key, page: next }),
  }
}

export function Pager({ page, pages, total, setPage }: { page: number; pages: number; total: number; setPage: (n: number) => void }) {
  if (!total) return null
  return (
    <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
      <span>{total} data</span>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <button type="button" className={button} disabled={page === 1} onClick={() => setPage(page - 1)}>← Sebelumnya</button>
          <span className="whitespace-nowrap">{page} / {pages}</span>
          <button type="button" className={button} disabled={page === pages} onClick={() => setPage(page + 1)}>Berikutnya →</button>
        </div>
      )}
    </div>
  )
}

export const Toolbar = ({ children, onReset }: { children: ReactNode; onReset?: () => void }) => (
  <div className="flex flex-wrap items-center gap-2">
    {children}
    {onReset && <button type="button" onClick={onReset} className="px-2 py-2 text-xs font-medium text-slate-500 underline">Reset filter</button>}
  </div>
)

export const Search = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={`${field} min-w-0 flex-1 basis-56`} />
)

export function DateRange({ from, to, setFrom, setTo }: { from: string; to: string; setFrom: (v: string) => void; setTo: (v: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <input type="date" aria-label="Dari tanggal" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={field} />
      <span className="text-xs text-slate-500">s/d</span>
      <input type="date" aria-label="Sampai tanggal" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={field} />
    </div>
  )
}

export const inDates = (at: number, from: string, to: string) =>
  (!from || at >= new Date(`${from}T00:00`).getTime()) && (!to || at <= new Date(`${to}T23:59:59.999`).getTime())