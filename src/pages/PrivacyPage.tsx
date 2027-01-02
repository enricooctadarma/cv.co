import { Link } from 'react-router'
import { Footer, LangSwitch, ThemeSwitch } from '../components/Controls'
import { auth } from '../firebase'
import { useT } from '../i18n'

const owner = 'Enrico Octadarma'
const github = 'https://github.com/enricooctadarma'

export default function PrivacyPage() {
  const t = useT()
  const site = window.location.host
  const home = auth.currentUser ? '/dashboard' : '/'
  const parts = [
    [t('Data yang disimpan', 'Data we store'), t('Nama, email, dan foto profil akun Google; nama panggilan, umur, dan peran; isi CV dan surat lamaran termasuk nomor HP, alamat, foto, dan tanda tangan.', 'Your Google name, email, and photo; nickname, age, and role; your CV and letters, including phone, address, photo, and signature.')],
    [t('Transaksi dan aktivitas', 'Transactions and activity'), t('Saldo dan riwayat token, pesanan (nomor, paket, nominal, status, waktu), jumlah pemakaian AI, laporan yang kamu kirim, dan catatan error.', 'Token balance and history, orders (ID, pack, amount, status, time), AI usage counts, reports you send, and error logs.')],
    [t('Kegunaan data', 'How your data is used'), t('Untuk menjalankan akun dan dokumenmu, membuat PDF, memproses pembayaran, membantu saat ada masalah, dan mencegah penyalahgunaan. Data tidak dijual.', 'To run your account and documents, create PDFs, process payments, help with problems, and prevent abuse. Your data is not sold.')],
    [t('Akses pengelola', 'Admin access'), t('Panel pengelola menampilkan profil, saldo, pesanan, dan laporan, tanpa isi CV atau surat. Pengelola database secara teknis dapat mengakses data tersimpan dan hanya melakukannya bila diperlukan.', 'The admin panel shows profiles, balances, orders, and reports, not CV or letter content. The database owner can technically access stored data and only does so when needed.')],
    [t('Layanan pihak ketiga', 'Third-party services'), t('Google Firebase (login dan database), Midtrans (pembayaran QRIS), Google Gemini (ringkasan AI: profesi, pengalaman, pendidikan, keahlian), Google Fonts, dan Vercel (hosting). Masing-masing punya kebijakan privasi sendiri.', 'Google Firebase (sign-in and database), Midtrans (QRIS payments), Google Gemini (AI summary: job title, experience, education, skills), Google Fonts, and Vercel (hosting). Each has its own privacy policy.')],
    [t('Menghapus data', 'Deleting your data'), t('Hapus akun lewat Pengaturan akun. Akun login, profil, CV, dan surat dihapus. Saldo, riwayat token, pesanan, laporan, catatan error dan pemakaian, serta sidik (hash) email masih disimpan untuk pembukuan dan pencegahan penyalahgunaan.', 'Delete your account in Account settings. Your sign-in, profile, CVs, and letters are deleted. Balance, token history, orders, reports, error and usage logs, and a hash of your email are kept for bookkeeping and abuse prevention.')],
    [t('Hak kamu', 'Your rights'), t('Kamu bisa meminta akses, perbaikan, atau penghapusan data lewat menu Laporkan masalah atau kontak di bawah.', 'You can ask to access, correct, or delete your data through Report a problem or the contact below.')],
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
          <p className="mt-1 text-xs text-teal-100">{t('Terakhir diperbarui: 2 Januari 2027', 'Last updated: January 2, 2027')}</p>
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