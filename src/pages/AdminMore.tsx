import { useSettings } from '../store/useSettings'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { confirmDialog, toast } from '../components/Feedback'
import Select from '../components/Select'
import Suggest from '../components/Suggest'
import { Badge, button, card, date, field, Note, primary, rupiah, Segmented } from '../components/AdminUi'
import { api } from './AdminPage'

type Item = { id: string; email?: string; uid?: string; at: number; createdAt: number; paidAt: number; type?: string; amount?: number; reason?: string; price?: number; tokens?: number; status?: string; admin?: string; action?: string; target?: string; before?: unknown; after?: unknown }

function useItems(action: string) {
  const [items, setItems] = useState<Item[] | null>(null)
  const load = useCallback(() => api<{ items: Item[] }>({ action }).then((d) => setItems(d.items)).catch((e) => { setItems([]); toast(e.message, 'error') }), [action])
  useEffect(() => { load() }, [load])
  return { items, load }
}

const Empty = ({ items }: { items: unknown[] | null }) =>
  !items?.length ? <Note>{items ? 'Belum ada.' : 'Memuat...'}</Note> : null

const types: Record<string, string> = { starter: 'Token gratis', purchase: 'Pembelian', download: 'Unduh PDF', admin: 'Koreksi admin' }

export function Tokens() {
  const { items, load } = useItems('tokens')
  const [email, setEmail] = useState('')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<'add' | 'sub'>('add')
  const [emails, setEmails] = useState<string[]>([])
  useEffect(() => {
    api<{ users: { email: string }[] }>({ action: 'users' })
      .then((d) => setEmails(d.users.map((u) => u.email).filter((v) => v !== '-').sort()))
      .catch((e) => toast(e.message, 'error'))
  }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const value = (mode === 'add' ? 1 : -1) * Number(amount)
    if (!(await confirmDialog(`${mode === 'add' ? 'Tambah' : 'Kurangi'} ${amount} token ${mode === 'add' ? 'ke' : 'dari'} ${email}?`, true))) return
    setBusy(true)
    try {
      await api({ action: 'adjust', email, amount: value, reason })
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

  const label = 'block text-xs font-bold text-slate-500'

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[20rem_1fr]">
      <form onSubmit={save} className={`${card} space-y-4`}>
        <Segmented options={[['add', '+ Tambah'], ['sub', '− Kurangi']] as const} value={mode} onChange={setMode} />
        <label className={label}>Email user<Suggest options={emails} required type="email" placeholder="Ketik atau pilih email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${field} mt-1.5 w-full`} /></label>
        <div>
          <label className={label}>Jumlah token<input required type="number" min="1" max="10000" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} mt-1.5 w-full`} /></label>
          <div className="mt-2 flex gap-2">
            {[10, 20, 50, 100].map((n) => <button key={n} type="button" onClick={() => setAmount(String(n))} className={`${button} flex-1`}>{n}</button>)}
          </div>
        </div>
        <label className={label}>Alasan<input required pattern=".*\S.*" placeholder="Contoh: bonus, salah potong" value={reason} onChange={(e) => setReason(e.target.value)} className={`${field} mt-1.5 w-full`} /></label>
        <button type="submit" disabled={busy} className={`${primary} w-full`}>{busy ? 'Memproses...' : mode === 'add' ? 'Tambah token' : 'Kurangi token'}</button>
      </form>
      <div className="min-w-0 space-y-2">
        <Empty items={items} />
        {items?.map((x) => (
          <div key={x.id} className={`${card} flex items-center justify-between gap-3`}>
            <div className="min-w-0">
              <p className="break-all font-medium">{x.email}</p>
              <p className="text-xs text-slate-500">{types[x.type ?? ''] ?? x.type} · {date(x.at)}{x.reason && ` · ${x.reason}`}</p>
            </div>
            <b className={`whitespace-nowrap text-base ${(x.amount ?? 0) > 0 ? 'text-emerald-600' : 'text-red-600'}`}>{(x.amount ?? 0) > 0 && '+'}{x.amount}</b>
          </div>
        ))}
      </div>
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
      <div className={`${card} flex flex-wrap items-center gap-2`}>
        <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Semua status</option>
          <option value="pending">pending</option>
          <option value="paid">paid</option>
          <option value="failed">failed</option>
        </Select>
        <input type="date" aria-label="Dari tanggal" value={from} onChange={(e) => setFrom(e.target.value)} className={field} />
        <span className="text-slate-500">sampai</span>
        <input type="date" aria-label="Sampai tanggal" value={to} onChange={(e) => setTo(e.target.value)} className={field} />
        <button type="button" onClick={csv} disabled={!list?.length} className={`${button} ml-auto`}>Ekspor CSV</button>
      </div>
      <Empty items={list} />
      {list?.map((o) => (
        <div key={o.id} className={`${card} flex flex-wrap items-center gap-3`}>
          <div className="mr-auto min-w-0">
            <p className="break-all font-medium">{o.email}</p>
            <p className="break-all text-xs text-slate-500">{o.id}</p>
            <p className="text-xs text-slate-500">Dibuat {date(o.createdAt)} · Dibayar {date(o.paidAt)}</p>
          </div>
          <div className="text-right">
            <p className="font-bold">{rupiah(o.price ?? 0)}</p>
            <p className="text-xs text-slate-500">{o.tokens} token</p>
          </div>
          <Badge text={o.status ?? ''} />
          {o.status !== 'paid' && <button type="button" onClick={() => recheck(o.id)} className={button}>Cek ulang</button>}
        </div>
      ))}
    </div>
  )
}

export function Logs() {
  const { items } = useItems('logs')
  return (
    <div className="space-y-2">
      <Empty items={items} />
      {items?.map((x) => (
        <div key={x.id} className={card}>
          <div className="flex flex-wrap justify-between gap-2">
            <p className="flex min-w-0 flex-wrap items-center gap-2"><Badge text={x.action ?? ''} /><span className="break-all font-medium">{x.target}</span></p>
            <p className="text-xs text-slate-500">{date(x.at)}</p>
          </div>
          <p className="mt-2 text-xs text-slate-500">Oleh {x.admin}{x.reason && ` · ${x.reason}`}</p>
          <details className="mt-1 text-xs">
            <summary className="cursor-pointer font-medium">Lihat perubahan</summary>
            <p className="mt-1 break-all">{String(x.before)} → {String(x.after ?? '-')}</p>
          </details>
        </div>
      ))}
    </div>
  )
}
type Report = { id: string; email: string; category: string; message: string; orderId: string; status: string; note: string; reply?: string; createdAt: number }

function ReportCard({ report, onSaved }: { report: Report; onSaved: () => void }) {
  const [note, setNote] = useState(report.note)
  const [answer, setAnswer] = useState(report.reply ?? '')
  const save = async (status: string) => {
    try {
      await api({ action: 'report', reportId: report.id, status, note, reply: answer })
      toast('Laporan diperbarui')
      onSaved()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }
  return (
    <div className={`${card} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex min-w-0 flex-wrap items-center gap-2"><Badge text={report.status} /><span className="break-all font-bold">{report.category} · {report.email}</span></p>
        <p className="text-xs text-slate-500">{date(report.createdAt)}</p>
      </div>
      {report.orderId && <p className="break-all text-xs text-slate-500">Pesanan: {report.orderId}</p>}
      <p className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3">{report.message}</p>
      <label className="block text-xs font-bold text-slate-500">Balasan untuk user (muncul sebagai notifikasi)
        <textarea rows={3} maxLength={1000} value={answer} onChange={(e) => setAnswer(e.target.value)} className={`${field} mt-1.5 w-full font-normal`} />
      </label>
      <label className="block text-xs font-bold text-slate-500">Catatan internal (hanya admin)
        <textarea rows={1} value={note} onChange={(e) => setNote(e.target.value)} className={`${field} mt-1.5 w-full font-normal`} />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Status" value={report.status} onChange={(e) => save(e.target.value)}>
          <option value="baru">baru</option>
          <option value="diproses">diproses</option>
          <option value="selesai">selesai</option>
        </Select>
        <a href={`mailto:${report.email}?subject=${encodeURIComponent(`Laporan ${report.category} - CV.Enrico`)}`} className={button}>Balas email</a>
        <button type="button" onClick={() => save(report.status)} className={`${primary} ml-auto`}>Simpan & kirim</button>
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
    <form onSubmit={save} className="space-y-4">
      <section className={`${card} space-y-3`}>
        <h2 className="font-bold">Paket token</h2>
        {form.packs.map((p, i) => (
          <div key={i} className="grid grid-cols-2 gap-3">
            {number(`Paket ${i + 1}: token`, p.tokens, (n) => setPack(i, 'tokens', n), 1)}
            {number('Harga (Rp)', p.price, (n) => setPack(i, 'price', n), 1000)}
          </div>
        ))}
      </section>
      <section className={`${card} space-y-3`}>
        <h2 className="font-bold">Aturan pemakaian</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {number('Token gratis akun baru', form.starter, (n) => set({ starter: n }), 0)}
          {number('Token per unduhan', form.cost, (n) => set({ cost: n }), 1)}
          {number('Ringkasan AI per hari', form.aiLimit, (n) => set({ aiLimit: n }), 0)}
        </div>
      </section>
      <section className={`${card} space-y-3`}>
        <h2 className="font-bold">Web</h2>
        <label className="block">Pengumuman (kosongkan untuk menyembunyikan)
          <textarea maxLength={300} rows={2} value={form.announcement} onChange={(e) => set({ announcement: e.target.value })} className={`${field} mt-1 w-full`} />
        </label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={form.maintenance} onChange={(e) => set({ maintenance: e.target.checked })} />Mode perbaikan</label>
      </section>
      <button type="submit" disabled={!dirty} className={`${primary} w-full`}>Simpan pengaturan</button>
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
    <div className="space-y-2">
      <Empty items={errors} />
      {errors?.map((x) => (
        <div key={x.id} className={`${card} flex flex-wrap items-center gap-3 ${x.resolved ? 'opacity-60' : ''}`}>
          <div className="mr-auto min-w-0 flex-1 basis-52">
            <p className="font-bold capitalize">{x.type}</p>
            <p className="break-words text-xs">{x.message}</p>
            <p className="break-all text-xs text-slate-500">{date(x.createdAt)}{x.uid && ` · ${x.uid}`}</p>
          </div>
          {x.resolved ? <Badge text="Beres" /> : <button type="button" onClick={() => resolve(x.id)} className={button}>Sudah beres</button>}
        </div>
      ))}
    </div>
  )
}