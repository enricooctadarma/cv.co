import { useT } from '../i18n'
import { useDocs, type CvDoc } from '../store/useDocs'
import { toast } from './Feedback'

const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export default function CvTools({ doc, onApply }: { doc: CvDoc; onApply: () => void }) {
  const t = useT()
  const patch = useDocs((s) => s.patch)
  const { data } = doc
  const empty = !data.fullName && !data.summary && !data.experiences.length && !data.educations.length
  const write = (id: string, en: string) => (doc.lang === 'id' ? id : en)
  const summaries = [
    write('Lulusan baru jurusan [jurusan] yang tertarik pada bidang [bidang]. Terbiasa belajar cepat dan bekerja dalam tim.', 'Recent [major] graduate interested in [field]. A fast learner who works well in a team.'),
    write('[Profesi] dengan pengalaman [jumlah] tahun di bidang [bidang]. Berhasil [pencapaian utama].', '[Job title] with [number] years of experience in [field]. Successfully [key achievement].'),
  ]
  const duties = [
    write('Membuat dan memelihara [produk] menggunakan [alat].', 'Built and maintained [product] using [tools].'),
    write('Bekerja sama dengan tim [nama tim] untuk menyelesaikan [hasil].', 'Worked with the [team] team to deliver [result].'),
    write('Meningkatkan [hal] sebesar [angka]% dengan cara [cara].', 'Improved [metric] by [number]% by [method].'),
  ]

  const update = (change: Partial<CvDoc['data']>) => {
    patch(doc.id, { data: { ...data, ...change } })
    onApply()
  }
  const sample = () => update({
    fullName: 'Rina Contoh', headline: 'Web Developer', email: 'rina@contoh.com', phone: '0812-0000-0000', address: 'Jakarta',
    summary: `<p>${write('Web developer yang senang membuat halaman yang mudah dipakai.', 'Web developer who enjoys building easy to use pages.')}</p>`,
    experiences: [{ id: crypto.randomUUID(), category: '', position: 'Web Developer Intern', company: 'PT Contoh Digital | Jakarta', start: '', end: '', description: `<p>${write('Membuat halaman dashboard dengan React.', 'Built dashboard pages with React.')}</p>` }],
    educations: [{ id: crypto.randomUUID(), school: 'Universitas Contoh | Jakarta', major: write('Sistem Informasi', 'Information Systems'), start: '', end: '' }],
    skills: ['JavaScript', 'React', 'SQL'],
  })
  const addSummary = (text: string) => {
    const old = !data.summary || data.summary.startsWith('<') ? data.summary : `<p>${escape(data.summary)}</p>`
    update({ summary: `${old}<p>${escape(text)}</p>` })
    toast(t('Ditambahkan ke Ringkasan', 'Added to Summary'))
  }
  const copy = (text: string) => navigator.clipboard.writeText(text)
    .then(() => toast(t('Kalimat disalin', 'Sentence copied')))
    .catch(() => toast(t('Gagal menyalin', 'Copy failed'), 'error'))
  const row = 'w-full border border-slate-200 px-3 py-2 text-left text-xs'

  return (
    <div className="mb-3 space-y-2">
      {empty && <button type="button" onClick={sample} className="w-full bg-teal-700 py-2 text-sm font-medium text-white">{t('Isi dengan data contoh', 'Fill with sample data')}</button>}
      <details className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
        <summary className="cursor-pointer font-semibold">{t('Saran kalimat', 'Sentence ideas')}</summary>
        <p className="mt-2 text-xs text-slate-500">{t('Ganti bagian dalam [kurung] dengan datamu.', 'Replace the [brackets] with your details.')}</p>
        <p className="mt-3 mb-1 text-xs font-bold">{t('Ringkasan (klik untuk menambahkan)', 'Summary (click to add)')}</p>
        <div className="space-y-1">{summaries.map((s) => <button key={s} type="button" onClick={() => addSummary(s)} className={row}>{s}</button>)}</div>
        <p className="mt-3 mb-1 text-xs font-bold">{t('Tugas pengalaman (klik untuk menyalin)', 'Duties (click to copy)')}</p>
        <div className="space-y-1">{duties.map((s) => <button key={s} type="button" onClick={() => copy(s)} className={row}>{s}</button>)}</div>
      </details>
    </div>
  )
}