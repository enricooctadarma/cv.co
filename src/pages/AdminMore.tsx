import { useSettings } from '../store/useSettings'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { confirmDialog, toast } from '../components/Feedback'
import Select from '../components/Select'
import { api } from './AdminPage'

type Item = { id: string; email?: string; uid?: string; at: number; createdAt: number; paidAt: number; type?: string; amount?: number; reason?: string; price?: number; tokens?: number; status?: string; admin?: string; action?: string; target?: string; before?: unknown; after?: unknown }

const card = 'rounded-2xl border border-slate-200 bg-white p-4 text-sm'
const field = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm'
const date = (n: number) => (n ? new Date(n).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-')

function useItems(action: string) {
  const [items, setItems] = useState<Item[] | null>(null)
  const load = useCallback(() => api<{ items: Item[] }>({ action }).then((d) => setItems(d.items)).catch((e) => { setItems([]); toast(e.message, 'error') }), [action])
  useEffect(() => { load() }, [load])
  return { items, load }
}

const Empty = ({ items }: { items: unknown[] | null }) =>
  !items?.length ? <p className="text-sm text-slate-500">{items ? 'Belum ada.' : 'Memuat...'}</p> : null

export function Tokens() {
  const { items, load } = useItems('tokens')
  const [email, setEmail] = useState('')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!(await confirmDialog(`Ubah saldo ${email} sebanyak ${amount} token?`, true))) return
    setBusy(true)
    try {
      await api({ action: 'adjust', email, amount: Number(amount), reason })
      toast('Saldo diubah')
      setAmount('')
      setReason('')
      load()
    } catch {
      toast('Gagal. Cek email, dan saldo tidak boleh minus.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <form onSubmit={save} className={`${card} grid gap-2 sm:grid-cols-2`}>
        <input required type="email" placeholder="Email user" aria-label="Email user" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        <input required type="number" step="1" placeholder="Jumlah (minus untuk kurangi)" aria-label="Jumlah token" value={amount} onChange={(e) => setAmount(e.target.value)} className={field} />
        <input required pattern=".*\S.*" placeholder="Alasan (wajib)" aria-label="Alasan" value={reason} onChange={(e) => setReason(e.target.value)} className={`${field} sm:col-span-2`} />
        <button type="submit" disabled={busy} className="rounded-lg bg-teal-700 py-2 font-medium text-white disabled:opacity-40 sm:col-span-2">Ubah saldo</button>
      </form>
      <Empty items={items} />
      {items?.map((x) => (
        <div key={x.id} className={`${card} flex justify-between gap-3`}>
          <div className="min-w-0">
            <p className="break-all font-medium">{x.email}</p>
            <p className="text-xs text-slate-500">{x.type} · {date(x.at)}{x.reason && ` · ${x.reason}`}</p>
          </div>
          <b>{x.amount}</b>
        </div>
      ))}
    </div>
  )
}

export function Transactions() {
  const { items, load } = useItems('orders')
  const [status, setStatus] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const list = items?.filter((o) =>
    (status === 'all' || o.status === status) &&
    (!from || o.createdAt >= new Date(`${from}T00:00`).getTime()) &&
    (!to || o.createdAt <= new Date(`${to}T23:59:59`).getTime())) ?? null

  const recheck = async (id: string) => {
    try {
      const { status } = await api<{ status: string }>({ action: 'recheck', orderId: id })
      toast(`Status: ${status}`, 'info')
      load()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  const csv = () => {
    // Awalan = + - @ diberi tanda kutip supaya tidak dijalankan sebagai rumus
    const cell = (v: unknown) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`
    const rows = [['Pesanan', 'Email', 'Token', 'Nominal', 'Status', 'Dibuat', 'Dibayar'], ...(list ?? []).map((o) => [o.id, o.email, o.tokens, o.price, o.status, date(o.createdAt), date(o.paidAt)])]
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'transaksi.csv'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 10000)
    toast('CSV diunduh')
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Semua status</option>
          <option value="pending">pending</option>
          <option value="paid">paid</option>
          <option value="failed">failed</option>
        </Select>
        <input type="date" aria-label="Dari tanggal" value={from} onChange={(e) => setFrom(e.target.value)} className={field} />
        <input type="date" aria-label="Sampai tanggal" value={to} onChange={(e) => setTo(e.target.value)} className={field} />
        <button type="button" onClick={csv} disabled={!list?.length} className={`${field} disabled:opacity-40`}>Ekspor CSV</button>
      </div>
      <Empty items={list} />
      {list?.map((o) => (
        <div key={o.id} className={`${card} flex flex-wrap items-center gap-3`}>
          <div className="mr-auto min-w-0">
            <p className="break-all font-medium">{o.email}</p>
            <p className="break-all text-xs text-slate-500">{o.id}</p>
            <p className="text-xs text-slate-500">Dibuat {date(o.createdAt)} · Dibayar {date(o.paidAt)}</p>
          </div>
          <span>{o.tokens} token · Rp{o.price?.toLocaleString('id-ID')} · <b>{o.status}</b></span>
          {o.status !== 'paid' && <button type="button" onClick={() => recheck(o.id)} className={field}>Cek ulang</button>}
        </div>
      ))}
    </div>
  )
}

export function Logs() {
  const { items } = useItems('logs')
  return (
    <div className="space-y-3">
      <Empty items={items} />
      {items?.map((x) => (
        <div key={x.id} className={card}>
          <p className="break-all font-medium">{x.action} · {x.target}</p>
          <p className="text-xs text-slate-500">{x.admin} · {date(x.at)}</p>
          <p className="text-xs">{String(x.before)} → {String(x.after ?? '-')}{x.reason && ` · ${x.reason}`}</p>
        </div>
      ))}
    </div>
  )
}
type Report = { id: string; email: string; category: string; message: string; orderId: string; status: string; note: string; createdAt: number }

function ReportCard({ report, onSaved }: { report: Report; onSaved: () => void }) {
  const [note, setNote] = useState(report.note)
  const save = async (status: string) => {
    try {
      await api({ action: 'report', reportId: report.id, status, note })
      toast('Laporan diperbarui')
      onSaved()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }
  return (
    <div className={`${card} space-y-2`}>
      <p className="break-all font-medium">{report.category} · {report.email}</p>
      <p className="break-all text-xs text-slate-500">{date(report.createdAt)}{report.orderId && ` · ${report.orderId}`}</p>
      <p className="whitespace-pre-wrap break-words">{report.message}</p>
      <textarea aria-label="Catatan admin" placeholder="Catatan" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={`${field} w-full`} />
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Status" value={report.status} onChange={(e) => save(e.target.value)}>
          <option value="baru">baru</option>
          <option value="diproses">diproses</option>
          <option value="selesai">selesai</option>
        </Select>
        <button type="button" onClick={() => save(report.status)} className={field}>Simpan catatan</button>
        <a href={`mailto:${report.email}?subject=${encodeURIComponent(`Laporan ${report.category} - CV.Enrico`)}`} className={field}>Balas email</a>
      </div>
    </div>
  )
}

export function Reports() {
  const { items, load } = useItems('reports')
  const reports = items as unknown as Report[] | null
  return (
    <div className="space-y-3">
      <Empty items={reports} />
      {reports?.map((r) => <ReportCard key={r.id} report={r} onSaved={load} />)}
    </div>
  )
}
export function SettingsForm() {
  const live = useSettings()
  const [form, setForm] = useState(live)
  const [dirty, setDirty] = useState(false)
  useEffect(() => { if (!dirty) setForm(live) }, [live, dirty])
  const set = (patch: Partial<typeof live>) => { setForm({ ...form, ...patch }); setDirty(true) }
  const setPack = (i: number, key: 'tokens' | 'price', value: number) => set({ packs: form.packs.map((p, n) => (n === i ? { ...p, [key]: value } : p)) })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!(await confirmDialog('Simpan pengaturan? Langsung berlaku untuk semua user.', true))) return
    try {
      await api({ action: 'settings', settings: form })
      setDirty(false)
      toast('Pengaturan disimpan')
    } catch (error) {
      toast((error as Error).message, 'error')
    }
  }

  const number = (label: string, value: number, onChange: (n: number) => void, min: number) => (
    <label className="block">{label}<input required type="number" min={min} step="1" value={value} onChange={(e) => onChange(Number(e.target.value))} className={`${field} mt-1 w-full`} /></label>
  )

  return (
    <form onSubmit={save} className={`${card} space-y-3`}>
      {form.packs.map((p, i) => (
        <div key={i} className="grid grid-cols-2 gap-2">
          {number(`Paket ${i + 1}: token`, p.tokens, (n) => setPack(i, 'tokens', n), 1)}
          {number('Harga (Rp)', p.price, (n) => setPack(i, 'price', n), 1000)}
        </div>
      ))}
      {number('Token gratis akun baru', form.starter, (n) => set({ starter: n }), 0)}
      {number('Token per unduhan', form.cost, (n) => set({ cost: n }), 1)}
      {number('Batas ringkasan AI per hari', form.aiLimit, (n) => set({ aiLimit: n }), 0)}
      <label className="block">Pengumuman di web (kosongkan untuk menyembunyikan)
        <textarea maxLength={300} rows={2} value={form.announcement} onChange={(e) => set({ announcement: e.target.value })} className={`${field} mt-1 w-full`} />
      </label>
      <label className="flex gap-2"><input type="checkbox" checked={form.maintenance} onChange={(e) => set({ maintenance: e.target.checked })} />Mode perbaikan</label>
      <button type="submit" disabled={!dirty} className="w-full rounded-lg bg-teal-700 py-2 font-medium text-white disabled:opacity-40">Simpan</button>
    </form>
  )
}
type AppError = { id: string; type: string; message: string; uid: string; resolved: boolean; createdAt: number }

export function System() {
  const { items, load } = useItems('errors')
  const errors = items as unknown as AppError[] | null
  const resolve = async (errorId: string) => {
    try {
      await api({ action: 'resolve', errorId })
      toast('Ditandai beres')
      load()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }
  return (
    <div className="space-y-3">
      <Empty items={errors} />
      {errors?.map((x) => (
        <div key={x.id} className={`${card} flex flex-wrap items-center gap-3 ${x.resolved ? 'opacity-60' : ''}`}>
          <div className="mr-auto min-w-0">
            <p className="font-medium">{x.type}</p>
            <p className="break-words text-xs">{x.message}</p>
            <p className="break-all text-xs text-slate-500">{date(x.createdAt)}{x.uid && ` · ${x.uid}`}</p>
          </div>
          {x.resolved ? <span>Beres</span> : <button type="button" onClick={() => resolve(x.id)} className={field}>Sudah beres</button>}
        </div>
      ))}
    </div>
  )
}