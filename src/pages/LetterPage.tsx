import { useMemo, useState } from 'react'
import PdfPreview from '../components/PdfPreview'
import RichEditor from '../components/RichEditor'
import SignaturePad from '../components/SignaturePad'
import ViewToggle, { type View } from '../components/ViewToggle'
import { useDebounce } from '../hooks/useDebounce'
import { useT } from '../i18n'
import LetterDocument from '../pdf/LetterDocument'
import { useCvStore } from '../store/useCvStore'
import { useLetterStore } from '../store/useLetterStore'
import { papers, usePrefs, type Paper } from '../store/usePrefs'
import { plain } from '../pdf/richPdf'

const input = 'mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900'
const label = 'block text-xs font-medium text-slate-500'
const fields = [
  ['company', 'Nama perusahaan', 'Company', []],
  ['position', 'Posisi yang dilamar', 'Position', ['Web Developer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Mobile Developer', 'UI/UX Designer', 'Staff Administrasi']],
  ['source', 'Sumber lowongan (opsional)', 'Vacancy source (optional)', ['LinkedIn', 'Jobstreet', 'Glints', 'Website perusahaan', 'Instagram', 'Job fair']],
  ['city', 'Kota penulisan surat', 'City', ['Medan', 'Deli Serdang', 'Pekanbaru', 'Jakarta', 'Bandung', 'Surabaya', 'Batam']],
  ['attachments', 'Lampiran', 'Attachments', ['CV', 'CV, Ijazah, Transkrip Nilai', 'CV, Ijazah, Transkrip Nilai, Sertifikat, Portofolio']],
] as const
const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const toHtml = (list: string[]) => list.filter(Boolean).map((p) => `<p>${escape(p)}</p>`).join('')

export default function LetterPage() {
  const t = useT()
  const [view, setView] = useState<View>('edit')
  const data = useCvStore((state) => state.data)
  const { info, update } = useLetterStore()
  const { paper, lang, set } = usePrefs()
  const body = info.body.startsWith('<') ? info.body : toHtml(info.body.split(/\n\s*\n/))
  const preview = useDebounce(info)
  const doc = useMemo(() => {
    const html = preview.body.startsWith('<') ? preview.body : toHtml(preview.body.split(/\n\s*\n/))
    return <LetterDocument data={data} info={{ ...preview, body: html }} paper={paper} lang={lang} />
  }, [data, preview, paper, lang])

  const createDraft = () => {
    if (info.body && !window.confirm(t('Ganti isi surat yang sekarang?', 'Replace the current letter?'))) return
    const { company, position, source } = info
    const last = data.experiences.find((e) => !e.category)
    const place = last?.company.split('|')[0].trim()
    const skills = data.skills.join(', ')
    update({ body: toHtml([
      t(`Sehubungan dengan lowongan ${position}${source ? ` yang saya ketahui melalui ${source}` : ''}, saya bermaksud melamar posisi tersebut di ${company}.`,
        `I am writing to apply for the ${position} position at ${company}${source ? `, which I found through ${source}` : ''}.`),
      plain(data.summary),
      last ? t(`Pengalaman terakhir saya adalah sebagai ${last.position} di ${place}.`, `My most recent role was ${last.position} at ${place}.`) : '',
      skills && t(`Keahlian saya meliputi ${skills}.`, `My skills include ${skills}.`),
      t('Besar harapan saya untuk dapat mengikuti wawancara. Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.',
        'I would welcome the opportunity to discuss my application in an interview. Thank you for your consideration.'),
    ]) })
  }

  return (
    <>
      <ViewToggle view={view} onChange={setView} />
      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className={`min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:h-[calc(100vh-7rem)] lg:overflow-y-auto ${view === 'edit' ? '' : 'hidden lg:block'}`}>
          <h1 className="text-xl font-bold">{t('Surat lamaran', 'Cover letter')}</h1>
          <div className="grid gap-4 md:grid-cols-2">
            {fields.map(([name, id, en, options]) => (
              <label key={name} className={label}>
                {t(id, en)}
                <input list={`list-${name}`} value={info[name]} onChange={(e) => update({ [name]: e.target.value })} className={input} />
                <datalist id={`list-${name}`}>{options.map((o) => <option key={o} value={o} />)}</datalist>
              </label>
            ))}
          </div>
          <button type="button" onClick={createDraft} disabled={!info.company || !info.position} className="w-full rounded-lg bg-teal-700 py-2.5 text-sm font-medium text-white disabled:opacity-40">
            {t('Buat draf otomatis', 'Generate draft')}
          </button>
          <div className={label}>
            {t('Isi surat', 'Letter body')}
            <RichEditor value={body} onChange={(html) => update({ body: html })} />
          </div>
          <SignaturePad value={info.signature} onChange={(signature) => update({ signature })} />
        </div>

        <div className={`min-w-0 flex-col gap-3 lg:flex lg:h-[calc(100vh-7rem)] ${view === 'preview' ? 'flex' : 'hidden'}`}>
          <select value={paper} onChange={(e) => set({ paper: e.target.value as Paper })} className="self-start border border-slate-200 bg-white px-3 py-2 text-sm">
            {Object.keys(papers).map((p) => <option key={p}>{p}</option>)}
          </select>
          <PdfPreview doc={doc} />
        </div>
      </div>
    </>
  )
}