import { useSettings } from '../store/useSettings'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { confirmDialog, Modal, toast } from '../components/Feedback'
import Select from '../components/Select'
import Suggest from '../components/Suggest'
import { Badge, button, card, date, DateRange, field, inDates, line, Note, Pager, panel, primary, rupiah, Search, Segmented, Toolbar, usePaged } from '../components/AdminUi'
import { api } from './AdminPage'

type Item = { id: string; email?: string; uid?: string; at: number; createdAt: number; paidAt: number; type?: string; amount?: number; reason?: string; price?: number; tokens?: number; status?: string; admin?: string; action?: string; target?: string; before?: unknown; after?: unknown }

function useItems(action: string) {
  const [items, setItems] = useState<Item[] | null>(null)
  const load = useCallback(() => api<{ items: Item[] }>({ action }).then((d) => setItems(d.items)).catch((e) => { setItems([]); toast(e.message, 'error') }), [action])
  useEffect(() => { load() }, [load])
  return { items, load }
}

const Empty = ({ items, total }: { items: unknown[]; total: unknown[] | null }) =>
  !items.length ? <Note>{!total ? 'Memuat...' : total.length ? 'Tidak ada yang cocok dengan filter.' : 'Belum ada.'}</Note> : null

// Server hanya mengirim 200 data terbaru untuk laporan dan log
const Limit = ({ total }: { total: unknown[] | null }) =>
  total?.length === 200 ? <p className="text-xs text-slate-500">Menampilkan 200 catatan terbaru.</p> : null

// Kata kunci dan rentang tanggal, dipakai semua daftar
function useFilter() {
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const match = (at: number, ...text: unknown[]) => inDates(at, from, to) && text.join(' ').toLowerCase().includes(search.trim().toLowerCase())
  const clear = () => { setSearch(''); setFrom(''); setTo('') }
  return { search, setSearch, from, setFrom, to, setTo, match, clear, active: !!(search || from || to), sig: `${search}|${from}|${to}` }
}

export const types: Record<string, string> = { starter: 'Token gratis', purchase: 'Pembelian', download: 'Unduh PDF', admin: 'Koreksi admin' }

export function Tokens() {
  const { items, load } = useItems('tokens')
  const [email, setEmail] = useState('')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<'add' | 'sub'>('add')
  const [emails, setEmails] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const [type, setType] = useState('all')
  const filter = useFilter()
  const list = (items ?? []).filter((x) => (type === 'all' || x.type === type) && filter.match(x.at, x.email, x.reason))
  const paged = usePaged(list, `${filter.sig}|${type}`)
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
      setAdding(false)
      load()
    } catch {
      toast('Gagal. Cek email, dan saldo tidak boleh minus.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const label = 'block text-xs font-bold text-slate-500'

  return (
    <div className="space-y-3">
      <Toolbar onReset={filter.active || type !== 'all' ? () => { filter.clear(); setType('all') } : undefined}>
        <Search value={filter.search} onChange={filter.setSearch} placeholder="Cari email atau alasan" />
        <Select aria-label="Jenis" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">Semua jenis</option>
          {Object.entries(types).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </Select>
        <DateRange {...filter} />
        <button type="button" onClick={() => setAdding(true)} className={`${primary} ml-auto`}>Koreksi token</button>
      </Toolbar>
      <Empty items={list} total={items} />
      {!!list.length && (
        <div className={panel}>
          {paged.shown.map((x) => (
            <div key={x.id} className={`${line} flex items-center justify-between gap-3`}>
              <div className="min-w-0">
                <p className="truncate font-medium">{x.email}</p>
                <p className="break-words text-xs text-slate-500">{types[x.type ?? ''] ?? x.type} · {date(x.at)}{x.reason && ` · ${x.reason}`}</p>
              </div>
              <b className={`whitespace-nowrap ${(x.amount ?? 0) > 0 ? 'text-emerald-600' : 'text-red-600'}`}>{(x.amount ?? 0) > 0 && '+'}{x.amount}</b>
            </div>
          ))}
        </div>
      )}
      <Pager {...paged} />
      {adding && (
        <Modal title="Koreksi token" onClose={() => setAdding(false)}>
          <form onSubmit={save} className="space-y-4 text-sm">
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
        </Modal>
      )}
    </div>
  )
}

export function Transactions() {
  const { items, load } = useItems('orders')
  const [status, setStatus] = useState<'all' | 'paid' | 'pending' | 'failed'>('all')
  const filter = useFilter()
  const matches = (items ?? []).filter((o) => filter.match(o.createdAt, o.email, o.id))
  const list = matches.filter((o) => status === 'all' || o.status === status)
  const paged = usePaged(list, `${filter.sig}|${status}`)
  const count = (s: string) => matches.filter((o) => o.status === s).length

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
    const rows = [['Pesanan', 'Email', 'Token', 'Nominal', 'Status', 'Dibuat', 'Dibayar'], ...list.map((o) => [o.id, o.email, o.tokens, o.price, o.status, date(o.createdAt), date(o.paidAt)])]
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
      <Segmented options={[['all', `Semua (${matches.length})`], ['paid', `Lunas (${count('paid')})`], ['pending', `Pending (${count('pending')})`], ['failed', `Gagal (${count('failed')})`]] as const} value={status} onChange={setStatus} />
      <Toolbar onReset={filter.active || status !== 'all' ? () => { filter.clear(); setStatus('all') } : undefined}>
        <Search value={filter.search} onChange={filter.setSearch} placeholder="Cari email atau nomor pesanan" />
        <DateRange {...filter} />
        <button type="button" onClick={csv} disabled={!list.length} className={`${button} ml-auto`}>Ekspor CSV</button>
      </Toolbar>
      <Empty items={list} total={items} />
      {!!list.length && (
        <div className={panel}>
          {paged.shown.map((o) => (
            <div key={o.id} className={`${line} flex flex-wrap items-center gap-3`}>
              <div className="mr-auto min-w-0 flex-1 basis-52">
                <p className="truncate font-medium">{o.email}</p>
                <p className="text-xs text-slate-500">{date(o.createdAt)} · {o.tokens} token{!!o.paidAt && ` · dibayar ${date(o.paidAt)}`}</p>
                <p className="truncate text-xs text-slate-400" title={o.id}>{o.id}</p>
              </div>
              <span className="whitespace-nowrap font-bold">{rupiah(o.price ?? 0)}</span>
              <Badge text={o.status ?? ''} />
              {o.status !== 'paid' && <button type="button" onClick={() => recheck(o.id)} className={button}>Cek ulang</button>}
            </div>
          ))}
        </div>
      )}
      <Pager {...paged} />
    </div>
  )
}

export function Logs() {
  const { items } = useItems('logs')
  const [action, setAction] = useState('all')
  const filter = useFilter()
  const list = (items ?? []).filter((x) => (action === 'all' || x.action === action) && filter.match(x.at, x.target, x.admin, x.reason))
  const paged = usePaged(list, `${filter.sig}|${action}`)
  const actions = [...new Set((items ?? []).map((x) => x.action ?? ''))].sort()
  return (
    <div className="space-y-3">
      <Toolbar onReset={filter.active || action !== 'all' ? () => { filter.clear(); setAction('all') } : undefined}>
        <Search value={filter.search} onChange={filter.setSearch} placeholder="Cari target, admin, atau alasan" />
        <Select aria-label="Aksi" value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="all">Semua aksi</option>
          {actions.map((a) => <option key={a} value={a}>{a}</option>)}
        </Select>
        <DateRange {...filter} />
      </Toolbar>
      <Empty items={list} total={items} />
      {!!list.length && (
        <div className={panel}>
          {paged.shown.map((x) => (
            <div key={x.id} className={line}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex min-w-0 flex-wrap items-center gap-2"><Badge text={x.action ?? ''} /><span className="break-all font-medium">{x.target}</span></p>
                <p className="text-xs text-slate-500">{date(x.at)}</p>
              </div>
              <p className="mt-1 break-words text-xs text-slate-500">Oleh {x.admin}{x.reason && ` · ${x.reason}`}</p>
              <details className="mt-1 text-xs">
                <summary className="cursor-pointer font-medium">Lihat perubahan</summary>
                <p className="mt-1 break-all">{String(x.before)} → {String(x.after ?? '-')}</p>
              </details>
            </div>
          ))}
        </div>
      )}
      <Pager {...paged} />
      <Limit total={items} />
    </div>
  )
}
type Report = { id: string; email: string; category: string; message: string; orderId: string; status: string; note: string; reply?: string; createdAt: number }

function ReportCard({ report, onSaved }: { report: Report; onSaved: () => unknown }) {
  const [note, setNote] = useState(report.note)
  const [answer, setAnswer] = useState(report.reply ?? '')
  const [saving, setSaving] = useState('')
  const save = async (status: string) => {
    setSaving(status)
    try {
      await api({ action: 'report', reportId: report.id, status, note, reply: answer })
      toast('Laporan diperbarui')
      await onSaved()
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setSaving('')
    }
  }
  return (
    <details className={card}>
      <summary className="flex cursor-pointer flex-wrap items-center gap-2">
        <Badge text={report.status} />
        <span className="min-w-0 break-all font-bold">{report.category} · {report.email}</span>
        <span className="ml-auto text-xs text-slate-500">{date(report.createdAt)}</span>
        <span className="w-full truncate text-xs text-slate-500">{report.message}</span>
      </summary>
      <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
      {report.orderId && <p className="break-all text-xs text-slate-500">Pesanan: {report.orderId}</p>}
      <p className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3">{report.message}</p>
      <label className="block text-xs font-bold text-slate-500">Balasan untuk user (muncul sebagai notifikasi)
        <textarea rows={3} maxLength={1000} value={answer} onChange={(e) => setAnswer(e.target.value)} className={`${field} mt-1.5 w-full font-normal`} />
      </label>
      <label className="block text-xs font-bold text-slate-500">Catatan internal (hanya admin)
        <textarea rows={1} value={note} onChange={(e) => setNote(e.target.value)} className={`${field} mt-1.5 w-full font-normal`} />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented options={[['baru', 'Baru'], ['diproses', 'Diproses'], ['selesai', 'Selesai']] as const}
          value={(saving || report.status) as 'baru' | 'diproses' | 'selesai'} onChange={(next) => { if (!saving && next !== report.status) save(next) }} />
        <a href={`mailto:${report.email}?subject=${encodeURIComponent(`Laporan ${report.category} - CV.Enrico`)}`} className={button}>Balas email</a>
        <button type="button" disabled={!!saving} onClick={() => save(report.status)} className={`${primary} ml-auto`}>{saving ? 'Menyimpan...' : 'Simpan & kirim'}</button>
      </div>
      </div>
    </details>
  )
}

export function Reports() {
  const { items, load } = useItems('reports')
  const reports = items as unknown as Report[] | null
  const [status, setStatus] = useState<'all' | 'baru' | 'diproses' | 'selesai'>('all')
  const [category, setCategory] = useState('all')
  const filter = useFilter()
  const matches = (reports ?? []).filter((r) => (category === 'all' || r.category === category) && filter.match(r.createdAt, r.email, r.message, r.orderId))
  const list = matches.filter((r) => status === 'all' || r.status === status)
  const paged = usePaged(list, `${filter.sig}|${status}|${category}`)
  const count = (s: string) => matches.filter((r) => r.status === s).length
  return (
    <div className="space-y-3">
      <Segmented options={[['all', `Semua (${matches.length})`], ['baru', `Baru (${count('baru')})`], ['diproses', `Diproses (${count('diproses')})`], ['selesai', `Selesai (${count('selesai')})`]] as const} value={status} onChange={setStatus} />
      <Toolbar onReset={filter.active || status !== 'all' || category !== 'all' ? () => { filter.clear(); setStatus('all'); setCategory('all') } : undefined}>
        <Search value={filter.search} onChange={filter.setSearch} placeholder="Cari email, isi, atau pesanan" />
        <Select aria-label="Kategori" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">Semua kategori</option>
          <option value="pembayaran">pembayaran</option>
          <option value="unduhan">unduhan</option>
          <option value="akun">akun</option>
          <option value="lainnya">lainnya</option>
        </Select>
        <DateRange {...filter} />
      </Toolbar>
      <Empty items={list} total={reports} />
      {paged.shown.map((r) => <ReportCard key={r.id} report={r} onSaved={load} />)}
      <Pager {...paged} />
      <Limit total={reports} />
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
    <form onSubmit={save} className="max-w-2xl space-y-4">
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
  const [status, setStatus] = useState<'open' | 'done' | 'all'>('open')
  const [type, setType] = useState('all')
  const filter = useFilter()
  const matches = (errors ?? []).filter((x) => (type === 'all' || x.type === type) && filter.match(x.createdAt, x.message, x.uid))
  const list = matches.filter((x) => status === 'all' || x.resolved === (status === 'done'))
  const paged = usePaged(list, `${filter.sig}|${status}|${type}`)
  const done = matches.filter((x) => x.resolved).length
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
      <Segmented options={[['open', `Belum beres (${matches.length - done})`], ['done', `Beres (${done})`], ['all', `Semua (${matches.length})`]] as const} value={status} onChange={setStatus} />
      <Toolbar onReset={filter.active || type !== 'all' ? () => { filter.clear(); setType('all') } : undefined}>
        <Search value={filter.search} onChange={filter.setSearch} placeholder="Cari pesan atau UID" />
        <Select aria-label="Jenis error" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">Semua jenis</option>
          <option value="pembayaran">pembayaran</option>
          <option value="unduhan">unduhan</option>
          <option value="ai">ai</option>
        </Select>
        <DateRange {...filter} />
      </Toolbar>
      <Empty items={list} total={errors} />
      {!!list.length && (
        <div className={panel}>
          {paged.shown.map((x) => (
            <div key={x.id} className={`${line} flex flex-wrap items-start gap-3`}>
              <div className="mr-auto min-w-0 flex-1 basis-52">
                <p className="flex flex-wrap items-center gap-2"><Badge text={x.type} /><span className="text-xs text-slate-500">{date(x.createdAt)}</span></p>
                <details className="mt-1 text-xs">
                  <summary className="cursor-pointer truncate">{x.message}</summary>
                  <p className="mt-1 break-words">{x.message}</p>
                  {x.uid && <p className="mt-1 break-all text-slate-500">UID: {x.uid}</p>}
                </details>
              </div>
              {x.resolved ? <Badge text="Beres" /> : <button type="button" onClick={() => resolve(x.id)} className={button}>Sudah beres</button>}
            </div>
          ))}
        </div>
      )}
      <Pager {...paged} />
      <Limit total={errors} />
    </div>
  )
}