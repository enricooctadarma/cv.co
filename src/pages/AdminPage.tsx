import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ThemeSwitch } from '../components/Controls'
import { confirmDelete, confirmDialog, Modal, toast } from '../components/Feedback'
import { auth } from '../firebase'
import { Logs, Reports, SettingsForm, System, Tokens, Transactions } from './AdminMore'

type Order = { id: string; email?: string; price: number; tokens: number; status: string; createdAt: number }
type Summary = { totalUsers: number; newUsers: number; revenue: number; downloads: number; tokensUsed: number; aiToday: number; openReports: number; joined: number[]; paid: { at: number; price: number }[]; recent: Order[]; problems: Order[] }
type User = { uid: string; email: string; name: string; role: string; balance: number; disabled: boolean; created: number; lastLogin: number }
type Detail = { tokens: { id: string; type: string; amount: number; at: number }[]; orders: Order[] }

const card = 'rounded-2xl border border-slate-200 bg-white p-4'
const button = 'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs'
const rupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`
const date = (n: number) => (n ? new Date(n).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-')
const day = (n: number) => new Date(n).toLocaleDateString('en-CA')

export async function api<T>(body: object): Promise<T> {
  const res = await fetch('/api/admin', {
    method: 'POST',
    headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(res.status === 403 ? 'Kamu bukan admin' : `Gagal memuat (${res.status})`)
  return res.json()
}

function Chart({ title, points, format }: { title: string; points: [string, number][]; format: (n: number) => string }) {
  const max = Math.max(1, ...points.map((p) => p[1]))
  return (
    <div className={card}>
      <h2 className="mb-3 text-sm font-bold">{title}</h2>
      <div className="flex h-32 items-end gap-0.5 overflow-x-auto">
        {points.map(([label, value]) => (
          <div key={label} title={`${label}: ${format(value)}`} className="min-w-1.5 flex-1 rounded-t bg-teal-600" style={{ height: `${Math.max(2, (value / max) * 100)}%` }} />
        ))}
      </div>
      <p className="mt-2 flex justify-between text-xs text-slate-500"><span>{points[0]?.[0]}</span><span>{points.at(-1)?.[0]}</span></p>
    </div>
  )
}

function Orders({ title, orders }: { title: string; orders: Order[] }) {
  return (
    <div className={card}>
      <h2 className="mb-2 text-sm font-bold">{title}</h2>
      {!orders.length && <p className="text-sm text-slate-500">Belum ada.</p>}
      {orders.map((o) => (
        <div key={o.id} className="flex flex-wrap justify-between gap-2 border-t border-slate-100 py-2 text-sm">
          <span className="break-all">{o.email ?? date(o.createdAt)}</span><span>{rupiah(o.price)}</span><span className="font-medium">{o.status}</span>
        </div>
      ))}
    </div>
  )
}

function Overview() {
  const [from, setFrom] = useState(day(Date.now() - 6 * 864e5))
  const [to, setTo] = useState(day(Date.now()))
  const [data, setData] = useState<Summary | null>(null)
  const [error, setError] = useState('')
  const start = new Date(`${from}T00:00`).getTime()
  const end = new Date(`${to}T23:59:59`).getTime()

  useEffect(() => {
    let current = true
    setData(null)
    setError('')
    api<Summary>({ action: 'summary', from: start, to: end }).then((d) => current && setData(d)).catch((e) => current && setError(e.message))
    return () => { current = false }
  }, [start, end])

  const days: string[] = []
  for (let n = start; n <= end && days.length < 92; n += 864e5) days.push(day(n))
  const series = (items: [number, number][]) => days.map((d): [string, number] => [d, items.filter((i) => day(i[0]) === d).reduce((s, i) => s + i[1], 0)])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {([['Hari ini', 0], ['7 hari', 6], ['30 hari', 29]] as const).map(([label, back]) => (
          <button key={label} type="button" className={button} onClick={() => { setFrom(day(Date.now() - back * 864e5)); setTo(day(Date.now())) }}>{label}</button>
        ))}
        <input type="date" aria-label="Dari tanggal" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} className={button} />
        <input type="date" aria-label="Sampai tanggal" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} className={button} />
      </div>
      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : !data ? <p className="text-sm text-slate-500">Memuat...</p> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {[['Total user', data.totalUsers], ['User baru', data.newUsers], ['Omzet', rupiah(data.revenue)], ['Unduhan PDF', data.downloads], ['Token terpakai', data.tokensUsed], ['AI hari ini', data.aiToday], ['Laporan belum selesai', data.openReports]].map(([k, v]) => (
              <div key={k} className={card}><p className="text-xs text-slate-500">{k}</p><p className="text-2xl font-bold">{v}</p></div>
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <Chart title="Pemasukan per hari" format={rupiah} points={series(data.paid.map((p) => [p.at, p.price]))} />
            <Chart title="User baru per hari" format={String} points={series(data.joined.map((at) => [at, 1]))} />
          </div>
          <Orders title="Transaksi terbaru" orders={data.recent} />
          <Orders title="Pesanan pending atau gagal" orders={data.problems} />
        </>
      )}
    </div>
  )
}

function Users() {
  const [users, setUsers] = useState<User[] | null>(null)
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<User | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(() => api<{ users: User[] }>({ action: 'users' }).then((d) => setUsers(d.users)).catch((e) => setError(e.message)), [])
  useEffect(() => { load() }, [load])

  const show = (user: User) => {
    setOpen(user)
    setDetail(null)
    api<Detail>({ action: 'detail', uid: user.uid }).then(setDetail).catch((e) => toast(e.message, 'error'))
  }

  const act = async (user: User, action: 'block' | 'unblock' | 'delete') => {
    const ok = action === 'delete'
      ? await confirmDelete(`Hapus akun ${user.email}?`, user.email)
      : await confirmDialog(`${action === 'block' ? 'Blokir' : 'Buka blokir'} ${user.email}?`, action === 'block')
    if (!ok) return
    try {
      await api({ action, uid: user.uid })
      toast('Berhasil')
      load()
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  if (error) return <p role="alert" className="text-sm text-red-600">{error}</p>
  if (!users) return <p className="text-sm text-slate-500">Memuat...</p>
  const found = users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-3">
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau email" aria-label="Cari pengguna" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" />
      {found.map((u) => (
        <div key={u.uid} className={`${card} flex flex-wrap items-center gap-3 text-sm`}>
          <div className="mr-auto min-w-0">
            <p className="font-bold">{u.name} {u.disabled && <span className="text-xs text-red-600">Diblokir</span>}</p>
            <p className="break-all text-xs text-slate-500">{u.email} · {u.role}</p>
            <p className="text-xs text-slate-500">Daftar {date(u.created)} · Login {date(u.lastLogin)}</p>
          </div>
          <span className="font-bold">{u.balance} token</span>
          <button type="button" className={button} onClick={() => show(u)}>Detail</button>
          <button type="button" className={button} onClick={() => act(u, u.disabled ? 'unblock' : 'block')}>{u.disabled ? 'Buka blokir' : 'Blokir'}</button>
          <button type="button" className={`${button} text-red-600`} onClick={() => act(u, 'delete')}>Hapus</button>
        </div>
      ))}
      {open && (
        <Modal title={open.email} onClose={() => setOpen(null)}>
          {!detail ? <p className="text-sm text-slate-500">Memuat...</p> : (
            <div className="space-y-3">
              <div className={card}>
                <h3 className="mb-2 text-sm font-bold">Riwayat token</h3>
                {detail.tokens.map((x) => <p key={x.id} className="flex justify-between gap-2 text-xs"><span>{date(x.at)}</span><span>{x.type}</span><span>{x.amount}</span></p>)}
              </div>
              <Orders title="Riwayat pembayaran" orders={detail.orders} />
              <button type="button" className={button} onClick={() => setOpen(null)}>Tutup</button>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}

const tabs = ['Ringkasan', 'Pengguna', 'Token', 'Transaksi', 'Laporan', 'Pengaturan', 'Sistem', 'Log admin'] as const

export default function AdminPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Ringkasan')
  const [menu, setMenu] = useState(false)
  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 md:flex">
      <header className="flex items-center justify-between p-4 md:hidden">
        <button type="button" aria-label="Menu" aria-expanded={menu} className={button} onClick={() => setMenu(!menu)}>☰</button>
        <span className="font-bold">Admin · {tab}</span>
        <ThemeSwitch />
      </header>
      <nav className={`${menu ? 'block' : 'hidden'} space-y-1 border-slate-200 bg-white p-4 md:block md:w-52 md:shrink-0 md:border-r`}>
        <p className="mb-3 hidden font-bold md:block">CV.Enrico Admin</p>
        {tabs.map((name) => (
          <button key={name} type="button" onClick={() => { setTab(name); setMenu(false) }} className={`block w-full rounded-xl px-3 py-2 text-left text-sm font-medium ${tab === name ? 'bg-teal-700 text-white' : ''}`}>{name}</button>
        ))}
        <Link to="/dashboard" className="block px-3 py-2 text-sm">← Web utama</Link>
        <div className="hidden pt-3 md:block"><ThemeSwitch /></div>
      </nav>
      <main className="min-w-0 flex-1 p-4">{tab === 'Ringkasan' ? <Overview /> : tab === 'Pengguna' ? <Users /> : tab === 'Token' ? <Tokens /> : tab === 'Transaksi' ? <Transactions /> : tab === 'Laporan' ? <Reports /> : tab === 'Pengaturan' ? <SettingsForm /> : tab === 'Sistem' ? <System /> : <Logs />}</main>
    </div>
  )
}