import { Link } from 'react-router'
import { useT } from '../i18n'

export default function PrivacyPage() {
  const t = useT()
  const parts = [
    [t('Data yang disimpan', 'Data we store'), t('Nama, email, dan foto profil akun Google, serta isi CV dan surat lamaran yang kamu masukkan, termasuk nomor HP, alamat, foto, dan tanda tangan.', 'Your Google account name, email, and profile photo, plus what you enter in your CV and letters, including phone, address, photo, and signature.')],
    [t('Kegunaan', 'How it is used'), t('Hanya untuk menampilkan, menyimpan, dan membuat PDF dokumenmu. Data tidak dijual.', 'Only to show, save, and turn your documents into PDFs. It is not sold.')],
    [t('Tempat penyimpanan', 'Where it is stored'), t('Di Google Firebase dan di browser yang kamu pakai.', 'In Google Firebase and in your browser.')],
    [t('Menghapus data', 'Deleting your data'), t('Buka Pengaturan akun lalu pilih hapus akun.', 'Open Account settings and delete your account.')],
  ]
  return (
    <main className="mx-auto max-w-2xl space-y-5 px-5 py-10">
      <Link to="/" className="text-sm underline">{t('Kembali ke beranda', 'Back to home')}</Link>
      <h1 className="text-3xl font-bold">{t('Kebijakan Privasi', 'Privacy Policy')}</h1>
      {parts.map(([title, text]) => (
        <section key={title}><h2 className="font-bold">{title}</h2><p className="mt-1 text-sm">{text}</p></section>
      ))}
    </main>
  )
}