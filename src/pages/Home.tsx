import { useState } from 'react'
import { Link } from 'react-router'
import { Footer, LangSwitch, ThemeSwitch } from '../components/Controls'
import DocModal from '../components/DocModal'
import { confirmDelete, promptDialog, toast } from '../components/Feedback'
import Select from '../components/Select'
import { Rotating, Typing } from '../components/TextEffects'
import { useT } from '../i18n'
import { roleLabel } from '../roles'
import { docPath, maxDocs, modified, useDocs, type Doc } from '../store/useDocs'
import { useDisplayName, useProfile } from '../store/useProfile'
import { useNotif } from '../store/useNotif'

export function Welcome() {
  const t = useT()
  const steps = [
    [t('Isi data', 'Fill in your data'), t('Masuk dengan Google, lalu isi profil, pendidikan, dan pengalaman.', 'Sign in with Google, then add your profile, education, and experience.')],
    [t('Pilih tampilan', 'Pick a look'), t('Tentukan template, font, warna, dan bahasa CV.', 'Choose a template, font, color, and CV language.')],
    [t('Unduh PDF', 'Download the PDF'), t('CV dan surat lamaran siap dikirim.', 'Your CV and cover letter are ready to send.')],
  ]
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white text-slate-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between p-5">
        <span className="text-xl font-bold text-teal-700">CV.Enrico</span>
        <div className="flex items-center gap-2">
          <LangSwitch />
          <ThemeSwitch />
          <Link to="/dashboard" className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium hover:border-teal-600">{t('Masuk', 'Sign in')}</Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-16">
        <div className="py-10 sm:py-16 lg:grid lg:grid-cols-[1.4fr_1fr] lg:items-center lg:gap-10">
          <div className="fade-up max-w-3xl space-y-6">
            <h1 className="text-4xl font-bold leading-tight sm:text-6xl">
              <Rotating lines={[
                t('CV rapi, lamaran lebih percaya diri', 'A clean CV, a confident application'),
                t('Satu data, banyak CV untuk tiap posisi', 'One profile, a CV for every role'),
                t('Surat lamaran siap kirim dalam hitungan menit', 'A cover letter ready in minutes'),
              ]} />
            </h1>
            <p className="max-w-md text-lg text-slate-600">{t('Isi datamu sekali, lalu pakai untuk CV dan surat lamaran.', 'Enter your data once, use it for your CV and cover letter.')}</p>
            <Link to="/dashboard" className="inline-block rounded-full bg-teal-700 px-8 py-3 font-bold text-white shadow-lg shadow-teal-700/25 hover:-translate-y-1 hover:bg-teal-800">{t('Mulai sekarang', 'Get started')}</Link>
          </div>
          {/* Logo bergerak, hanya di layar lebar */}
          <div aria-hidden className="hidden justify-center lg:flex">
            <style>{`@keyframes float{0%,100%{translate:0 0;rotate:-4deg}50%{translate:0 -18px;rotate:4deg}}`}</style>
            <img src="/favicon.svg" alt="" className="w-64 rounded-[3.5rem] shadow-2xl shadow-teal-700/30 xl:w-72" style={{ animation: 'float 5s ease-in-out infinite' }} />
          </div>
        </div>
        <section className="mt-2">
          <h2 className="text-2xl font-bold">{t('Cara pakai', 'How it works')}</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-3">
            {steps.map(([title, text], i) => (
              <li key={title} className="lift rounded-2xl border border-transparent bg-white p-6 shadow-sm">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-teal-700 font-bold text-white">{i + 1}</span>
                <h3 className="mt-4 font-bold">{title}</h3>
                <p className="mt-2 text-sm text-slate-500">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer />
    </div>
  )
}

export function Dashboard() {
  const t = useT()
  const name = useDisplayName()
  const role = useProfile((s) => s.profile?.role)
  const { docs, add, patch, remove } = useDocs()
  const { unread } = useNotif()
  const [filter, setFilter] = useState<'all' | Doc['kind']>('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<'new' | 'name'>('new')
  const [modal, setModal] = useState<Doc['kind'] | null>(null)
  // Selama modal dokumen baru terbuka, riwayat ditahan supaya draf baru tidak muncul duluan
  const [frozen, setFrozen] = useState<Doc[] | null>(null)
  const list = frozen ?? docs
  const openModal = (kind: Doc['kind']) => {
    setFrozen(docs)
    setModal(kind)
  }
  const shown = list
    .filter((d) => (filter === 'all' || d.kind === filter) && d.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : b.updatedAt - a.updatedAt))
  const full = docs.length >= maxDocs
  const button = 'rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100'
  const filters = [['all', t('Semua', 'All')], ['cv', 'CV'], ['letter', t('Surat lamaran', 'Cover letters')]] as const

  const duplicate = (doc: Doc) => {
    // Akhiran salinan lama dibuang dulu supaya namanya tidak menumpuk
    const base = doc.name.replace(/(\s*(\((salinan|copy)\)|(salinan|copy) \(\d+\)))+$/i, '') || doc.name
    const word = t('salinan', 'copy')
    let n = 1
    while (docs.some((d) => d.name === `${base} ${word} (${n})`)) n++
    add({ ...doc, id: crypto.randomUUID(), name: `${base} ${word} (${n})`, updatedAt: Date.now() })
    toast(t('Dokumen diduplikat', 'Document duplicated'))
  }
  const rename = async (doc: Doc) => {
    const name = await promptDialog(t('Ganti nama dokumen', 'Rename document'), doc.name)
    if (!name) return
    patch(doc.id, { name })
    toast(t('Nama diperbarui', 'Name updated'))
  }
  const destroy = async (doc: Doc) => {
    if (!(await confirmDelete(t(`Hapus "${doc.name}"?`, `Delete "${doc.name}"?`), doc.name))) return
    remove(doc.id)
    toast(t('Dokumen dihapus', 'Document deleted'))
  }

  return (
    <div className="fade-up mx-auto max-w-5xl space-y-5 py-4">
      {unread > 0 && (
        <Link to="/notifikasi" className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm font-medium text-amber-700">
          <span>{t(`Ada ${unread} notifikasi baru.`, `You have ${unread} new ${unread > 1 ? 'notifications' : 'notification'}.`)}</span>
          <span className="whitespace-nowrap font-bold">{t('Lihat', 'View')} →</span>
        </Link>
      )}
      <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-gradient-to-r from-teal-800 to-slate-900 p-6 text-white">
        <div className="mr-auto">
          {role && <p className="mb-2 inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium">{roleLabel(role, t)}</p>}
          <h1 className="min-h-[1.3em] text-2xl font-bold"><Typing key={name} texts={[t('Halo', 'Hello'), t('Hai', 'Hi'), t('Selamat datang', 'Welcome')].map((word) => `${word}, ${name}`)} /></h1>
          <p className="mt-1 text-sm text-teal-100">{t('Lanjutkan draf atau buat dokumen baru.', 'Continue a draft or create a new document.')}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={full} onClick={() => openModal('cv')} className="whitespace-nowrap rounded-full bg-white px-5 py-2.5 text-sm font-bold text-teal-800 disabled:opacity-40">+ CV</button>
          <button type="button" disabled={full} onClick={() => openModal('letter')} className="whitespace-nowrap rounded-full border border-white/60 px-5 py-2.5 text-sm font-bold disabled:opacity-40">+ {t('Surat lamaran', 'Cover letter')}</button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-lg font-bold">{t('Dokumen saya', 'My documents')} <span className="text-sm font-normal text-slate-400">{list.length}/{maxDocs}</span></h2>
          <div className="inline-flex gap-1 rounded-xl bg-slate-200 p-1">
            {filters.map(([id, text]) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold ${filter === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
                {text}
              </button>
            ))}
          </div>
        </div>
        {list.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('Cari nama dokumen', 'Search documents')} aria-label={t('Cari nama dokumen', 'Search documents')}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" />
            <Select aria-label={t('Urutkan', 'Sort')} value={sort} onChange={(e) => setSort(e.target.value as 'new' | 'name')}>
              <option value="new">{t('Terbaru', 'Newest')}</option>
              <option value="name">{t('Nama A–Z', 'Name A–Z')}</option>
            </Select>
          </div>
        )}
      </div>

      {!shown.length && (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {list.length
            ? t('Tidak ada dokumen yang cocok.', 'No matching documents.')
            : t('Belum ada draf. Buat dokumen pertamamu dari tombol di atas.', 'No drafts yet. Create your first document above.')}
        </p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((doc) => (
          <li key={doc.id} className="lift flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
            <Link to={docPath(doc)} className="block text-left">
              <span className="inline-block rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800">{doc.kind === 'cv' ? 'CV' : t('Surat', 'Letter')}</span>
              <span className="mt-3 block truncate font-bold">{doc.name}</span>
              <span className="mt-1 block text-xs text-slate-500">{t('Terakhir diubah', 'Last modified')}: {modified(doc.updatedAt, t('id', 'en') as 'id' | 'en')}</span>
            </Link>
            <div className="mt-4 flex gap-1 border-t border-slate-100 pt-2">
              <button type="button" disabled={full} onClick={() => duplicate(doc)} className={`${button} disabled:opacity-40`}>{t('Duplikat', 'Duplicate')}</button>
              <button type="button" onClick={() => rename(doc)} className={button}>{t('Ganti nama', 'Rename')}</button>
              <button type="button" onClick={() => destroy(doc)} className={`${button} ml-auto text-red-600`}>{t('Hapus', 'Delete')}</button>
            </div>
          </li>
        ))}
      </ul>

      {modal && <DocModal kind={modal} onClose={() => { setModal(null); setFrozen(null) }} />}
    </div>
  )
}