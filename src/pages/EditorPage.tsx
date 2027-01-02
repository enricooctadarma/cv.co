import { toast } from '../components/Feedback'
import Select from '../components/Select'
import { useMemo, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import CvTools from '../components/CvTools'
import DocHeader from '../components/DocHeader'
import DownloadButton from '../components/DownloadButton'
import PdfPreview from '../components/PdfPreview'
import StylePanel from '../components/StylePanel'
import TemplatePicker from '../components/TemplatePicker'
import ViewToggle, { type View } from '../components/ViewToggle'
import { useDebounce } from '../hooks/useDebounce'
import { useT } from '../i18n'
import CvDocument from '../pdf/CvDocument'
import { findDoc, useDocs, type CvDoc } from '../store/useDocs'
import { papers, usePrefs, type Lang, type Paper } from '../store/usePrefs'
import DataPage from './DataPage'

const select = 'border border-slate-200 bg-white px-3 py-2 text-sm'

function Editor({ doc }: { doc: CvDoc }) {
  const t = useT()
  const [view, setView] = useState<View>('edit')
  const [version, setVersion] = useState(0)
  const patch = useDocs((s) => s.patch)
  const data = useDebounce(doc.data)
  const { line, styles, simple } = usePrefs()
  const style = useDebounce(JSON.stringify([styles, line, simple]), 300)
  const { template, paper, lang } = doc
  const look = template === 'resume' ? undefined : simple[template]
  const pdf = useMemo(
    () => <CvDocument data={data} template={template} paper={paper} lang={lang} look={look} />,
    [data, template, paper, lang, style],
  )

  return (
    <>
      <DocHeader doc={doc} />
      <ViewToggle view={view} onChange={setView} />
      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className={view === 'edit' ? 'min-w-0' : 'hidden lg:block'}>
          <CvTools doc={doc} onApply={() => setVersion((v) => v + 1)} />
          <DataPage key={version} id={doc.id} />
        </div>
        <div className={`min-w-0 flex-col gap-3 lg:flex lg:h-[calc(100vh-11rem)] ${view === 'preview' ? 'flex' : 'hidden'}`}>
          <div className="flex justify-end">
            <div>
              <DownloadButton doc={pdf} fileName={`CV - ${data.fullName}.pdf`} missing={data.fullName.trim() ? '' : t('Isi nama lengkap dulu', 'Add your full name first')} />
            </div>
          </div>
          <details className="max-h-[55%] shrink-0 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3">
            <summary className="cursor-pointer text-sm font-bold">{t('Atur tampilan', 'Appearance')}</summary>
            <div className="mt-3 space-y-3">
          <TemplatePicker value={template} onChange={(next) => { patch(doc.id, { template: next }); toast(t('Template diganti', 'Template changed')) }} />
          <div className="flex flex-wrap items-center gap-2">
            <Select aria-label={t('Ukuran kertas', 'Paper size')} value={paper} onChange={(e) => { patch(doc.id, { paper: e.target.value as Paper }); toast(t('Ukuran kertas diganti', 'Paper size changed')) }} className={select}>
              {Object.keys(papers).map((p) => <option key={p}>{p}</option>)}
            </Select>
            <Select aria-label={t('Bahasa CV', 'CV language')} value={lang} onChange={(e) => { patch(doc.id, { lang: e.target.value as Lang }); toast(t('Bahasa dokumen diganti', 'Document language changed')) }} className={select}>
              <option value="id">{t('CV: Indonesia', 'CV: Indonesian')}</option>
              <option value="en">{t('CV: Inggris', 'CV: English')}</option>
            </Select>
          </div>
            <StylePanel target={template} />
            </div>
          </details>
          <PdfPreview doc={pdf} />
        </div>
      </div>
    </>
  )
}

export default function EditorPage() {
  const { id } = useParams()
  const doc = useDocs((s) => findDoc(s.docs, id))
  if (doc?.kind !== 'cv') return <Navigate to="/dashboard" replace />
  return <Editor key={doc.id} doc={doc} />
}