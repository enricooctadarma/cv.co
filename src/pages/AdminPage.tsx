import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Badge, button, card, date, field, Note, rupiah, Segmented } from '../components/AdminUi'
import { ThemeSwitch } from '../components/Controls'
import { confirmDelete, confirmDialog, Modal, toast } from '../components/Feedback'
import { auth } from '../firebase'
import { Logs, Reports, SettingsForm, System, Tokens, Transactions } from './AdminMore'

type Order = { id: string; email?: string; price: number; tokens: number; status: string; createdAt: number }
type Summary = { totalUsers: number; newUsers: number; revenue: number; downloads: number; tokensUsed: number; aiToday: number; openReports: number; joined: number[]; paid: { at: number; price: number }[]; recent: Order[]; problems: Order[] }
type User = { uid: string; email: string; name: string; role: string; balance: number; disabled: boolean; created: number; lastLogin: number }
type Detail = { tokens: { id: string; type: string; amount: number; at: number }[]; orders: Order[] }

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

function Orders({ title, orders }: { title: string; orders: Order[] }) {
  return (
    <section className={card}>
      <h2 className="mb-2 font-bold">{title}</h2>
      {!orders.length && <p className="text-slate-500">Belum ada.</p>}
      {orders.map((o) => (
        <div key={o.id} className="flex items-center gap-3 border-t border-slate-100 py-3">
          <div className="mr-auto min-w-0">
            <p className="truncate font-medium">{o.email ?? `${o.tokens} token`}</p>
            <p className="text-xs text-slate-500">{date(o.createdAt)}</p>
          </div>
          <span className="whitespace-nowrap font-bold">{rupiah(o.price)}</span>
          <Badge text={o.status} />
        </div>
      ))}
    </section>
  )
}

const ranges = [['0', 'Hari ini'], ['6', '7 hari'], ['29', '30 hari']] as const

function Overview() {
  const [from, setFrom] = useState(day(Date.now() - 6 * 864e5))
  const [to, setTo] = useState(day(Date.now()))
  const [data, setData] = useState<Summary | null>(null)
  const [error, setError] = useState('')
  const start = new Date(`${from}T00:00`).getTime()
  const end = new Date(`${to}T23:59:59`).getTime()
  const active = to === day(Date.now()) ? ranges.find(([back]) => from === day(Date.now() - Number(back) * 864e5))?.[0] ?? '' : ''

  useEffect(() => {
    let current = true
    setData(null)
    setError('')
    api<Summary>({ action: 'summary', from: start, to: end }).then((d) => current && setData(d)).catch((e) => current && setError(e.message))
    return () => { current = false }
  }, [start, end])

  const stats = (list: [string, string | number][]) => (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {list.map(([label, value]) => (
        <div key={label} className={card}>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1 break-words text-2xl font-bold">{value}</p>
        </div>
      ))}
    </div>
  )

  return (
    <div className="space-y-4">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <Segmented options={ranges} value={active} onChange={(back) => { setFrom(day(Date.now() - Number(back) * 864e5)); setTo(day(Date.now())) }} />
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" aria-label="Dari tanggal" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} className={field} />
          <span className="text-slate-500">sampai</span>
          <input type="date" aria-label="Sampai tanggal" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} className={field} />
        </div>
      </div>
      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : !data ? <Note>Memuat...</Note> : (
        <>
          {stats([['Omzet', rupiah(data.revenue)], ['User baru', data.newUsers], ['Unduhan PDF', data.downloads], ['Token terpakai', data.tokensUsed]])}
          {stats([['Total user', data.totalUsers], ['AI hari ini', data.aiToday], ['Laporan belum selesai', data.openReports]])}
          <div className="grid items-start gap-3 xl:grid-cols-2">
            <Orders title="Transaksi terbaru" orders={data.recent} />
            <Orders title="Pesanan pending atau gagal" orders={data.problems} />
          </div>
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
  if (!users) return <Note>Memuat...</Note>
  const found = users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau email" aria-label="Cari pengguna" className={`${field} w-full`} />
        <span className="whitespace-nowrap text-xs text-slate-500">{found.length} user</span>
      </div>
      {!found.length && <Note>Tidak ada user yang cocok.</Note>}
      {found.map((u) => (
        <div key={u.uid} className={`${card} flex flex-wrap items-center gap-4`}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal-50 font-bold uppercase">{u.name.charAt(0)}</span>
          <div className="mr-auto min-w-0 flex-1 basis-52">
            <p className="flex flex-wrap items-center gap-2 font-bold">{u.name} <Badge text={u.disabled ? 'Diblokir' : 'Aktif'} /></p>
            <p className="break-all text-xs text-slate-500">{u.email} · {u.role}</p>
            <p className="text-xs text-slate-500">Daftar {date(u.created)} · Login {date(u.lastLogin)}</p>
          </div>
          <span className="font-bold">{u.balance} token</span>
          <div className="flex gap-2">
            <button type="button" className={button} onClick={() => show(u)}>Detail</button>
            <button type="button" className={button} onClick={() => act(u, u.disabled ? 'unblock' : 'block')}>{u.disabled ? 'Buka blokir' : 'Blokir'}</button>
            <button type="button" className={`${button} text-red-600`} onClick={() => act(u, 'delete')}>Hapus</button>
          </div>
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
const pages = { Ringkasan: Overview, Pengguna: Users, Token: Tokens, Transaksi: Transactions, Laporan: Reports, Pengaturan: SettingsForm, Sistem: System, 'Log admin': Logs }

export default function AdminPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Ringkasan')
  const [menu, setMenu] = useState(false)
  const Page = pages[tab]
  const brand = <Link to="/dashboard" className="text-lg font-bold">CV.Enrico <span className="text-teal-700">Admin</span></Link>
  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 md:flex">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-3 md:hidden">
        <button type="button" aria-label="Menu" aria-expanded={menu} className={button} onClick={() => setMenu(!menu)}>☰</button>
        {brand}
        <ThemeSwitch />
      </header>
      <aside className={`${menu ? 'block' : 'hidden'} border-slate-200 bg-white p-4 md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:border-r`}>
        <div className="mb-6 hidden px-3 pt-1 md:block">{brand}</div>
        <nav className="space-y-1">
          {tabs.map((name) => (
            <button key={name} type="button" aria-current={tab === name ? 'page' : undefined} onClick={() => { setTab(name); setMenu(false) }}
              className={`block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium ${tab === name ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              {name}
            </button>
          ))}
        </nav>
        <div className="mt-auto hidden pt-4 md:block"><ThemeSwitch /></div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <div className="mx-auto max-w-5xl space-y-5">
          <h1 className="text-2xl font-bold">{tab}</h1>
          <Page />
        </div>
      </main>
    </div>
  )
}