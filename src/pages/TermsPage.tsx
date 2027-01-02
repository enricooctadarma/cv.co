import { Link } from 'react-router'
import { Footer, LangSwitch, ThemeSwitch } from '../components/Controls'
import { auth } from '../firebase'
import { useT } from '../i18n'
import { useSettings } from '../store/useSettings'

const contactEmail = '' // isi email kontak, misalnya 'nama@gmail.com'
const card = 'rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed'

export default function TermsPage() {
  const t = useT()
  const { packs, starter, cost } = useSettings()
  const parts = [
    [t('Layanan', 'The service'), t('CV.Enrico membuat CV dan surat lamaran untuk diunduh sebagai PDF. Kamu bertanggung jawab atas kebenaran isinya. Pengguna di bawah 18 tahun perlu izin orang tua atau wali.', 'CV.Enrico creates CVs and cover letters as PDFs. You are responsible for their accuracy. Users under 18 need a parent or guardian\u2019s permission.')],
    [t('Token', 'Tokens'), t('Token hanya dipakai di web ini, tidak bisa diuangkan atau dipindahkan ke akun lain. Sisa token tidak bisa dipakai lagi setelah akun dihapus.', 'Tokens work only on this site, cannot be cashed out or transferred, and cannot be used after you delete your account.')],
    [t('Refund', 'Refunds'), t('Kalau sudah membayar tapi token tidak masuk, atau membayar dua kali, laporkan dalam 7 hari dengan nomor pesanan. Kami tambahkan tokennya atau kembalikan uangnya. Token yang sudah masuk atau terpakai tidak bisa direfund, kecuali kesalahan ada di sistem kami.', 'If you paid but got no tokens, or paid twice, report it within 7 days with the order ID. We will add the tokens or return the money. Delivered or used tokens are not refundable unless our system was at fault.')],
    [t('Larangan', 'Not allowed'), t('Dilarang mengakali pembayaran atau token, mengganggu layanan, atau memakai data orang lain tanpa izin. Akun yang melanggar dapat diblokir.', 'Do not bypass payments or tokens, disrupt the service, or use other people\u2019s data without permission. Violating accounts may be blocked.')],
    [t('Perubahan', 'Changes'), t('Harga dan ketentuan bisa berubah. Harga yang berlaku adalah yang tampil saat kamu membayar.', 'Prices and terms may change. The price shown when you pay applies.')],
  ]

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-5 py-4">
        <Link to={auth.currentUser ? '/dashboard' : '/'} className="text-lg font-bold text-teal-700">CV.Enrico</Link>
        <div className="flex items-center gap-2"><LangSwitch /><ThemeSwitch /></div>
      </header>
      <main className="mx-auto max-w-3xl space-y-4 px-5 pb-6">
        <h1 className="text-2xl font-bold">{t('Harga, Syarat, dan Refund', 'Pricing, Terms, and Refunds')}</h1>
        <section className={card}>
          <h2 className="font-bold">{t('Harga', 'Pricing')}</h2>
          <p>{t(`Akun baru mendapat ${starter} token. Satu unduhan PDF memakai ${cost} token. Bayar dengan QRIS.`, `New accounts get ${starter} tokens. One PDF download uses ${cost} tokens. Pay with QRIS.`)}</p>
          {packs.map((p) => <p key={p.tokens} className="font-medium">{p.tokens} token: Rp{p.price.toLocaleString('id-ID')}</p>)}
        </section>
        {parts.map(([title, text]) => (
          <section key={title} className={card}><h2 className="font-bold">{title}</h2><p>{text}</p></section>
        ))}
        <section className={card}>
          <h2 className="font-bold">{t('Kontak', 'Contact')}</h2>
          <p>Enrico Octadarma. {t('Masuk lalu pilih menu Laporkan masalah.', 'Sign in and choose Report a problem.')}</p>
          {contactEmail && <a href={`mailto:${contactEmail}`} className="underline">{contactEmail}</a>}
        </section>
      </main>
      <Footer />
    </div>
  )
}