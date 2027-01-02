import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Badge, button, card, date, field, line, Note, Pager, panel, rupiah, Search, Segmented, Toolbar, usePaged } from '../components/AdminUi'
import { ThemeSwitch } from '../components/Controls'
import { confirmDelete, confirmDialog, Modal, toast } from '../components/Feedback'
import Select from '../components/Select'
import { auth } from '../firebase'
import { Logs, Reports, SettingsForm, System, Tokens, Transactions, types } from './AdminMore'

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

function Orders({ orders }: { orders: Order[] }) {
  return (
    <>
      {!orders.length && <p className={`${line} text-slate-500`}>Belum ada.</p>}
      {orders.map((o) => (
        <div key={o.id} className={`${line} flex items-center gap-3`}>
          <div className="mr-auto min-w-0">
            <p className="truncate font-medium">{o.email ?? `${o.tokens} token`}</p>
            <p className="text-xs text-slate-500">{date(o.createdAt)}</p>
          </div>
          <span className="whitespace-nowrap font-bold">{rupiah(o.price)}</span>
          <Badge text={o.status} />
        </div>
      ))}
    </>
  )
}

const ranges = [['0', 'Hari ini'], ['6', '7 hari'], ['29', '30 hari'], ['custom', 'Pilih tanggal']] as const

function Overview({ go }: { go: (tab: Tab) => void }) {
  const [range, setRange] = useState<(typeof ranges)[number][0]>('6')
  const [from, setFrom] = useState(day(Date.now() - 6 * 864e5))
  const [to, setTo] = useState(day(Date.now()))
  const [list, setList] = useState<'recent' | 'problems'>('recent')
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

  const pick = (next: typeof range) => {
    setRange(next)
    if (next === 'custom') return
    setFrom(day(Date.now() - Number(next) * 864e5))
    setTo(day(Date.now()))
  }

  return (
    <div className="space-y-5">
      <Toolbar>
        <Segmented options={ranges} value={range} onChange={pick} />
        {range === 'custom' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <input type="date" aria-label="Dari tanggal" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} className={field} />
            <span className="text-xs text-slate-500">s/d</span>
            <input type="date" aria-label="Sampai tanggal" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} className={field} />
          </div>
        )}
      </Toolbar>
      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : !data ? <Note>Memuat...</Note> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {([['Omzet', rupiah(data.revenue)], ['User baru', data.newUsers], ['Unduhan PDF', data.downloads], ['Token terpakai', data.tokensUsed]] as const).map(([label, value]) => (
              <div key={label} className={card}>
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <p className="mt-1 break-words text-2xl font-bold">{value}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">Total user <b>{data.totalUsers}</b> · Ringkasan AI hari ini <b>{data.aiToday}</b></p>
          {data.openReports > 0 && (
            <button type="button" onClick={() => go('Laporan')} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-amber-50 px-4 py-3 text-left text-sm font-medium text-amber-700">
              <span>{data.openReports} laporan belum selesai</span>
              <span className="whitespace-nowrap font-bold">Buka →</span>
            </button>
          )}
          <section className="space-y-2">
            <Toolbar>
              <h2 className="mr-auto font-bold">Transaksi</h2>
              <Segmented options={[['recent', 'Terbaru'], ['problems', 'Pending / gagal']] as const} value={list} onChange={setList} />
            </Toolbar>
            <div className={panel}><Orders orders={data[list].slice(0, 5)} /></div>
            <button type="button" onClick={() => go('Transaksi')} className="text-xs font-bold text-teal-700">Lihat semua transaksi →</button>
          </section>
        </>
      )}
    </div>
  )
}

const sorts = {
  baru: (a: User, b: User) => b.created - a.created,
  login: (a: User, b: User) => b.lastLogin - a.lastLogin,
  saldo: (a: User, b: User) => b.balance - a.balance,
  nama: (a: User, b: User) => a.name.localeCompare(b.name),
}

function Users() {
  const [users, setUsers] = useState<User[] | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'active' | 'blocked'>('all')
  const [sort, setSort] = useState<keyof typeof sorts>('baru')
  const [open, setOpen] = useState<User | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [history, setHistory] = useState<'tokens' | 'orders'>('tokens')
  const [error, setError] = useState('')
  const load = useCallback(() => api<{ users: User[] }>({ action: 'users' }).then((d) => setUsers(d.users)).catch((e) => setError(e.message)), [])
  useEffect(() => { load() }, [load])

  const matches = (users ?? []).filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()))
  const found = matches.filter((u) => status === 'all' || u.disabled === (status === 'blocked')).sort(sorts[sort])
  const paged = usePaged(found, `${search}|${status}|${sort}`)

  const show = (user: User) => {
    setOpen(user)
    setDetail(null)
    setHistory('tokens')
    api<Detail>({ action: 'detail', uid: user.uid }).then(setDetail).catch((e) => toast(e.message, 'error'))
  }

  const act = async (user: User, action: 'block' | 'unblock' | 'delete') => {
    setOpen(null)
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
  const blocked = matches.filter((u) => u.disabled).length

  return (
    <div className="space-y-3">
      <Segmented options={[['all', `Semua (${matches.length})`], ['active', `Aktif (${matches.length - blocked})`], ['blocked', `Diblokir (${blocked})`]] as const} value={status} onChange={setStatus} />
      <Toolbar onReset={search || status !== 'all' ? () => { setSearch(''); setStatus('all') } : undefined}>
        <Search value={search} onChange={setSearch} placeholder="Cari nama atau email" />
        <Select aria-label="Urutkan" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof sorts)}>
          <option value="baru">Daftar terbaru</option>
          <option value="login">Login terakhir</option>
          <option value="saldo">Saldo terbanyak</option>
          <option value="nama">Nama A–Z</option>
        </Select>
      </Toolbar>
      {!found.length ? <Note>Tidak ada user yang cocok.</Note> : (
        <div className={panel}>
          {paged.shown.map((u) => (
            <div key={u.uid} className={`${line} flex items-center gap-3`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teal-50 font-bold uppercase">{u.name.charAt(0)}</span>
              <div className="mr-auto min-w-0">
                <p className="truncate font-bold">{u.name}</p>
                <p className="truncate text-xs text-slate-500">{u.email}</p>
              </div>
              {u.disabled && <Badge text="Diblokir" />}
              <span className="whitespace-nowrap text-xs font-bold">{u.balance} token</span>
              <button type="button" className={button} onClick={() => show(u)}>Detail</button>
            </div>
          ))}
        </div>
      )}
      <Pager {...paged} />
      {open && (
        <Modal title={open.email} onClose={() => setOpen(null)}>
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3">
              {([['Nama', open.name], ['Posisi', open.role], ['Daftar', date(open.created)], ['Login terakhir', date(open.lastLogin)], ['Saldo', `${open.balance} token`], ['Status', open.disabled ? 'Diblokir' : 'Aktif']] as const).map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="break-words font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <Segmented options={[['tokens', 'Riwayat token'], ['orders', 'Pembayaran']] as const} value={history} onChange={setHistory} />
            <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200">
              {!detail ? <p className={`${line} text-slate-500`}>Memuat...</p> : history === 'orders' ? <Orders orders={detail.orders} /> : (
                <>
                  {!detail.tokens.length && <p className={`${line} text-slate-500`}>Belum ada.</p>}
                  {detail.tokens.map((x) => (
                    <div key={x.id} className={`${line} flex items-center justify-between gap-3 text-xs`}>
                      <div><p className="font-medium">{types[x.type] ?? x.type}</p><p className="text-slate-500">{date(x.at)}</p></div>
                      <b className={x.amount > 0 ? 'text-emerald-600' : 'text-red-600'}>{x.amount > 0 && '+'}{x.amount}</b>
                    </div>
                  ))}
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <button type="button" className={button} onClick={() => act(open, open.disabled ? 'unblock' : 'block')}>{open.disabled ? 'Buka blokir' : 'Blokir'}</button>
              <button type="button" className={`${button} text-red-600`} onClick={() => act(open, 'delete')}>Hapus akun</button>
              <button type="button" className={`${button} ml-auto`} onClick={() => setOpen(null)}>Tutup</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

const menuGroups = [
  ['', ['Ringkasan']],
  ['Kelola', ['Pengguna', 'Token', 'Transaksi', 'Laporan']],
  ['Log', ['Error sistem', 'Log admin']],
  ['Konfigurasi', ['Pengaturan']],
] as const
type Tab = (typeof menuGroups)[number][1][number]
const slug = (name: string) => name.toLowerCase().replaceAll(' ', '-')
const groupOf = (tab: Tab) => menuGroups.find(([, names]) => (names as readonly string[]).includes(tab))?.[0] ?? ''
const pages = { Ringkasan: Overview, Pengguna: Users, Token: Tokens, Transaksi: Transactions, Laporan: Reports, 'Error sistem': System, 'Log admin': Logs, Pengaturan: SettingsForm }

export default function AdminPage() {
  // Halaman aktif disimpan di URL (/admin?menu=token), jadi tetap sama setelah di-refresh
  const [params, setParams] = useSearchParams()
  const tab = menuGroups.flatMap(([, names]) => [...names] as Tab[]).find((name) => slug(name) === params.get('menu')) ?? 'Ringkasan'
  const [menu, setMenu] = useState(false)
  const [opened, setOpened] = useState<string>(() => groupOf(tab))
  const Page = pages[tab]
  // Kalau halaman berubah (klik pintasan atau tombol back), grupnya ikut terbuka
  useEffect(() => { if (groupOf(tab)) setOpened(groupOf(tab)) }, [tab])
  const go = (next: Tab) => {
    setParams(next === 'Ringkasan' ? {} : { menu: slug(next) })
    setMenu(false)
    window.scrollTo(0, 0)
  }
  const brand = <span className="text-lg font-bold">CV.Enrico <span className="text-teal-700">Admin</span></span>
  const entry = (name: Tab, indent = '') => (
    <button key={name} type="button" aria-current={tab === name ? 'page' : undefined} onClick={() => go(name)}
      className={`block w-full rounded-xl px-3 py-2 text-left text-sm font-medium ${indent} ${tab === name ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
      {name}
    </button>
  )
  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 md:flex">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-3 md:hidden">
        <button type="button" aria-label="Menu" aria-expanded={menu} className={button} onClick={() => setMenu(!menu)}>☰</button>
        {brand}
        <ThemeSwitch />
      </header>
      <aside className={`${menu ? 'block' : 'hidden'} border-b border-slate-200 bg-white p-4 md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r`}>
        <div className="mb-5 hidden px-3 pt-1 md:block">{brand}</div>
        <nav className="space-y-1">
          {menuGroups.map(([group, names]) => {
            if (!group) return entry(names[0])
            const expanded = opened === group
            return (
              <div key={group}>
                <button type="button" aria-expanded={expanded} onClick={() => setOpened(expanded ? '' : group)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium hover:bg-slate-100 ${groupOf(tab) === group ? 'font-bold text-teal-700' : 'text-slate-600'}`}>
                  {group}
                  <span aria-hidden className="text-[10px] text-slate-400">{expanded ? '▲' : '▼'}</span>
                </button>
                {expanded && <div className="mt-0.5 space-y-0.5">{names.map((name) => entry(name, 'pl-6'))}</div>}
              </div>
            )
          })}
        </nav>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 px-1 pt-3 md:mt-auto">
          <Link to="/dashboard" className="text-xs font-medium text-slate-500">← Ke halaman user</Link>
          <div className="hidden md:block"><ThemeSwitch /></div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <div className="mx-auto max-w-4xl space-y-5">
          <h1 className="text-2xl font-bold">{tab}</h1>
          <Page key={tab} go={go} />
        </div>
      </main>
    </div>
  )
}