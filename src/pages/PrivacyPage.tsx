import { Link } from 'react-router'
import { Footer, LangSwitch, ThemeSwitch } from '../components/Controls'
import { auth } from '../firebase'
import { useT } from '../i18n'

const site = 'enricohulu.vercel.app'
const owner = 'Enrico Octadarma'
const github = 'https://github.com/enricooctadarma'

export default function PrivacyPage() {
  const t = useT()
  const home = auth.currentUser ? '/dashboard' : '/'
  const parts = [
    [t('Data yang disimpan', 'Data we store'), t('Nama, email, dan foto profil akun Google, nama panggilan, umur, dan peran yang kamu isi, serta isi CV dan surat lamaran yang kamu masukkan, termasuk nomor HP, alamat, foto, dan tanda tangan.', 'Your Google account name, email, and profile photo, your nickname, age, and role, plus what you enter in your CV and letters, including phone, address, photo, and signature.')],
    [t('Kegunaan data', 'How your data is used'), t('Untuk masuk ke akun, menyimpan dokumenmu, menampilkan pratinjau, dan membuat PDF. Data tidak dijual.', 'To sign you in, save your documents, show previews, and create PDFs. Your data is not sold.')],
    [t('Tempat penyimpanan', 'Where it is stored'), t('Di Google Firebase dan di penyimpanan browser yang kamu pakai.', 'In Google Firebase and in your browser storage.')],
    [t('Ringkasan AI', 'AI summary'), t('Jika kamu memakai tombol AI, data profesi, pengalaman, pendidikan, dan keahlian dikirim ke Google Gemini.', 'If you use the AI button, your job title, experience, education, and skills are sent to Google Gemini.')],
    [t('Layanan pihak ketiga', 'Third-party services'), t('Web ini memakai Google Firebase untuk login dan database, Google Gemini untuk ringkasan AI, Google Fonts untuk huruf, dan Vercel untuk hosting. Layanan tersebut punya kebijakan privasi sendiri.', 'This site uses Google Firebase for sign-in and database, Google Gemini for AI summaries, Google Fonts for typefaces, and Vercel for hosting. Each has its own privacy policy.')],
    [t('Menghapus data', 'Deleting your data'), t('Buka Pengaturan akun lalu pilih hapus akun. File PDF atau cadangan yang sudah kamu unduh tetap ada di perangkatmu.', 'Open Account settings and delete your account. PDFs or backups you downloaded stay on your device.')],
    [t('Token', 'Tokens'), t('Saldo token disimpan terpisah dari dokumenmu. Saldo dan sidik (hash) email tetap tersimpan setelah akun dihapus, agar token starter tidak bisa diklaim dua kali.', 'Your token balance is stored separately from your documents. The balance and a hash of your email are kept after account deletion, so starter tokens cannot be claimed twice.')],
  ]

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-5 py-4">
        <Link to={home} className="text-lg font-bold text-teal-700">CV.Enrico</Link>
        <div className="flex items-center gap-2"><LangSwitch /><ThemeSwitch /></div>
      </header>

      <main className="fade-up mx-auto max-w-3xl space-y-4 px-5 pb-6">
        <div className="rounded-3xl bg-gradient-to-r from-teal-800 to-slate-900 p-8 text-white">
          <h1 className="text-3xl font-bold">{t('Kebijakan Privasi', 'Privacy Policy')}</h1>
          <p className="mt-2 text-sm text-teal-100">
            {t(`Berlaku untuk ${site}, dikelola oleh ${owner}.`, `Applies to ${site}, run by ${owner}.`)}
          </p>
          <p className="mt-1 text-xs text-teal-100">{t('Terakhir diperbarui: 1 Januari 2027', 'Last updated: January 1, 2027')}</p>
        </div>

        {parts.map(([title, text]) => (
          <section key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-bold text-slate-900">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
          </section>
        ))}

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-bold text-slate-900">{t('Pemilik dan kontak', 'Owner and contact')}</h2>
          <dl className="mt-2 space-y-1 text-sm text-slate-600">
            <div><dt className="inline">{t('Pemilik', 'Owner')}: </dt><dd className="inline font-medium">{owner}</dd></div>
            <div><dt className="inline">Web: </dt><dd className="inline"><a href={`https://${site}`} className="underline">{site}</a></dd></div>
            <div><dt className="inline">GitHub: </dt><dd className="inline"><a href={github} target="_blank" rel="noreferrer" className="underline">enricooctadarma</a></dd></div>
          </dl>
        </section>

        <Link to={home} className="inline-block text-sm text-slate-500 underline">{t('Kembali ke beranda', 'Back to home')}</Link>
      </main>
      <Footer />
    </div>
  )
}