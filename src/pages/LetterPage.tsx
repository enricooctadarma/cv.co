import Select from '../components/Select'
import { useMemo, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import DocHeader from '../components/DocHeader'
import DownloadButton from '../components/DownloadButton'
import { confirmDialog, toast } from '../components/Feedback'
import PdfPreview from '../components/PdfPreview'
import RichEditor from '../components/RichEditor'
import SignaturePad from '../components/SignaturePad'
import Suggest from '../components/Suggest'
import StylePanel from '../components/StylePanel'
import ViewToggle, { type View } from '../components/ViewToggle'
import { useDebounce } from '../hooks/useDebounce'
import { useT } from '../i18n'
import LetterDocument from '../pdf/LetterDocument'
import { emptyData } from '../store/useCvStore'
import { findDoc, useDocs, type LetterDoc } from '../store/useDocs'
import type { LetterInfo } from '../store/useLetterStore'
import { papers, usePrefs, type Lang, type Paper } from '../store/usePrefs'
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

function Editor({ doc }: { doc: LetterDoc }) {
  const t = useT()
  const [view, setView] = useState<View>('edit')
  const { docs, patch } = useDocs()
  const cvs = docs.filter((d) => d.kind === 'cv')
  const { info, paper, lang } = doc
  const cv = cvs.find((c) => c.id === doc.cvId)
  const { senderName = '', senderEmail = '', senderPhone = '', senderAddress = '' } = info
  const data = useMemo(() => cv?.data ?? { ...emptyData, fullName: senderName, email: senderEmail, phone: senderPhone, address: senderAddress },
    [cv, senderName, senderEmail, senderPhone, senderAddress])
  const update = (part: Partial<LetterInfo>) => patch(doc.id, { info: { ...info, ...part } })
  const look = usePrefs((s) => s.simple.letter)
  const write = (id: string, en: string) => (lang === 'id' ? id : en)
  const body = info.body.startsWith('<') ? info.body : toHtml(info.body.split(/\n\s*\n/))
  const preview = useDebounce(info)
  const pdf = useMemo(() => {
    const html = preview.body.startsWith('<') ? preview.body : toHtml(preview.body.split(/\n\s*\n/))
    return <LetterDocument data={data} info={{ ...preview, body: html }} paper={paper} lang={lang} look={look} />
  }, [data, preview, paper, lang, look])

  const createDraft = async () => {
    if (info.body && !(await confirmDialog(t('Ganti isi surat yang sekarang?', 'Replace the current letter?'), true))) return
    const { company, position, source } = info
    const last = data.experiences.find((e) => !e.category)
    const place = last?.company.split('|')[0].trim()
    const skills = data.skills.join(', ')
    update({ body: toHtml([
      write(`Sehubungan dengan lowongan ${position}${source ? ` yang saya ketahui melalui ${source}` : ''}, saya bermaksud melamar posisi tersebut di ${company}.`,
        `I am writing to apply for the ${position} position at ${company}${source ? `, which I found through ${source}` : ''}.`),
      plain(data.summary),
      last ? write(`Pengalaman terakhir saya adalah sebagai ${last.position} di ${place}.`, `My most recent role was ${last.position} at ${place}.`) : '',
      skills && write(`Keahlian saya meliputi ${skills}.`, `My skills include ${skills}.`),
      write('Besar harapan saya untuk dapat mengikuti wawancara. Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.',
        'I would welcome the opportunity to discuss my application in an interview. Thank you for your consideration.'),
    ]) })
    toast(t('Draf surat dibuat', 'Letter draft created'))
  }

  return (
    <>
      <DocHeader doc={doc} />
      <ViewToggle view={view} onChange={setView} />
      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className={`min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:h-[calc(100vh-11rem)] lg:overflow-y-auto ${view === 'edit' ? '' : 'hidden lg:block'}`}>
          <h2 className="text-xl font-bold">{t('Surat lamaran', 'Cover letter')}</h2>
          <label className={label}>
            {t('Pakai data dari CV', 'Use data from CV')}
            <Select value={cv ? doc.cvId : ''} onChange={(e) => patch(doc.id, { cvId: e.target.value })} className={input}>
              <option value="">{t('Tanpa CV, isi sendiri', 'No CV, fill in manually')}</option>
              {cvs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </label>
          {!cv && (
            <div className="grid gap-4 md:grid-cols-2">
              {([['senderName', 'Nama lengkap', 'Full name'], ['senderEmail', 'Email', 'Email'], ['senderPhone', 'Nomor HP', 'Phone'], ['senderAddress', 'Alamat', 'Address']] as const).map(([name, id, en]) => (
                <label key={name} className={label}>{t(id, en)}<input value={info[name] ?? ''} onChange={(e) => update({ [name]: e.target.value })} className={input} /></label>
              ))}
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {fields.map(([name, id, en, options]) => (
              <label key={name} className={label}>
                {t(id, en)}
                <Suggest options={options} value={info[name]} onChange={(e) => update({ [name]: e.target.value })} className={input} />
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

        <div className={`min-w-0 flex-col gap-3 lg:flex lg:h-[calc(100vh-11rem)] ${view === 'preview' ? 'flex' : 'hidden'}`}>
          <div className="flex justify-end">
            <div>
              <DownloadButton doc={pdf} fileName={`Surat Lamaran - ${data.fullName}.pdf`} missing={!data.fullName.trim() ? t('Isi nama lengkap dulu', 'Add your full name first') : info.body ? '' : t('Isi surat masih kosong', 'The letter is still empty')} />
            </div>
          </div>
          <details className="max-h-[55%] shrink-0 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3">
            <summary className="cursor-pointer text-sm font-bold">{t('Atur tampilan', 'Appearance')}</summary>
            <div className="mt-3 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Select aria-label={t('Ukuran kertas', 'Paper size')} value={paper} onChange={(e) => { patch(doc.id, { paper: e.target.value as Paper }); toast(t('Ukuran kertas diganti', 'Paper size changed')) }} className="border border-slate-200 bg-white px-3 py-2 text-sm">
              {Object.keys(papers).map((p) => <option key={p}>{p}</option>)}
            </Select>
            <Select aria-label={t('Bahasa surat', 'Letter language')} value={lang} onChange={(e) => { patch(doc.id, { lang: e.target.value as Lang }); toast(t('Bahasa dokumen diganti', 'Document language changed')) }} className="border border-slate-200 bg-white px-3 py-2 text-sm">
              <option value="id">{t('Surat: Indonesia', 'Letter: Indonesian')}</option>
              <option value="en">{t('Surat: Inggris', 'Letter: English')}</option>
            </Select>
          </div>
            <StylePanel target="letter" />
            </div>
          </details>
          <PdfPreview doc={pdf} />
        </div>
      </div>
    </>
  )
}

export default function LetterPage() {
  const { id } = useParams()
  const doc = useDocs((s) => findDoc(s.docs, id))
  if (doc?.kind !== 'letter') return <Navigate to="/dashboard" replace />
  return <Editor key={doc.id} doc={doc} />
}