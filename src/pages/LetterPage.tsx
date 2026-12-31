import { PDFDownloadLink } from '@react-pdf/renderer'
import { useMemo } from 'react'
import PdfPreview from '../components/PdfPreview'
import { useDebounce } from '../hooks/useDebounce'
import LetterDocument from '../pdf/LetterDocument'
import { useCvStore } from '../store/useCvStore'
import { useLetterStore } from '../store/useLetterStore'
import { papers, usePrefs, type Paper } from '../store/usePrefs'

const input = 'w-full rounded-lg border bg-white p-2.5 text-sm'
const fields = [
  ['company', 'Nama perusahaan'],
  ['position', 'Posisi yang dilamar'],
  ['source', 'Sumber lowongan (opsional)'],
  ['city', 'Kota penulisan surat'],
  ['attachments', 'Lampiran, mis. CV, ijazah'],
] as const

export default function LetterPage() {
  const data = useCvStore((state) => state.data)
  const { info, update } = useLetterStore()
  const { paper, lang, set } = usePrefs()
  const preview = useDebounce(info)
  const doc = useMemo(
    () => <LetterDocument data={data} info={preview} paper={paper} lang={lang} />,
    [data, preview, paper, lang],
  )

  const createDraft = () => {
    if (info.body && !window.confirm('Ganti isi surat yang sekarang?')) return
    const { company, position, source } = info
    const last = data.experiences[0]
    const skills = data.skills.join(', ')
    const paragraphs = lang === 'id'
      ? [
          `Sehubungan dengan lowongan ${position}${source ? ` yang saya ketahui melalui ${source}` : ''}, saya bermaksud melamar posisi tersebut di ${company}.`,
          data.summary,
          last && `Pengalaman terakhir saya adalah sebagai ${last.position} di ${last.company}.`,
          skills && `Keahlian saya meliputi ${skills}.`,
          'Besar harapan saya untuk dapat mengikuti wawancara. Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.',
        ]
      : [
          `I am writing to apply for the ${position} position at ${company}${source ? `, which I found through ${source}` : ''}.`,
          data.summary,
          last && `My most recent role was ${last.position} at ${last.company}.`,
          skills && `My skills include ${skills}.`,
          'I would welcome the opportunity to discuss my application in an interview. Thank you for your consideration.',
        ]
    update({ body: paragraphs.filter(Boolean).join('\n\n') })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <h1 className="text-3xl font-bold">Surat lamaran</h1>
        {fields.map(([name, label]) => (
          <input key={name} value={info[name]} onChange={(e) => update({ [name]: e.target.value })} placeholder={label} className={input} />
        ))}
        <button type="button" onClick={createDraft} disabled={!info.company || !info.position} className="rounded-lg bg-teal-700 px-4 py-2 text-white disabled:opacity-40">
          Buat draf otomatis
        </button>
        <textarea value={info.body} onChange={(e) => update({ body: e.target.value })} rows={14} placeholder="Isi surat, bisa diedit" className={input} />
      </div>

      <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
        <div className="flex gap-2">
          <select value={paper} onChange={(e) => set({ paper: e.target.value as Paper })} className="rounded-lg border bg-white p-2">
            {Object.keys(papers).map((p) => <option key={p}>{p}</option>)}
          </select>
          <PDFDownloadLink key={paper + lang} document={doc} fileName="surat-lamaran.pdf" className="rounded-lg bg-teal-700 px-4 py-2 text-white">
            Unduh PDF
          </PDFDownloadLink>
        </div>
        <PdfPreview doc={doc} />
      </div>
    </div>
  )
}