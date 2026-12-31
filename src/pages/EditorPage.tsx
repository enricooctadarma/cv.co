import { PDFDownloadLink } from '@react-pdf/renderer'
import { useMemo } from 'react'
import PdfPreview from '../components/PdfPreview'
import { useT } from '../i18n'
import { useDebounce } from '../hooks/useDebounce'
import CvDocument, { type Template } from '../pdf/CvDocument'
import { useCvStore } from '../store/useCvStore'
import { papers, usePrefs, type Paper } from '../store/usePrefs'
import DataPage from './DataPage'

const select = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm'

export default function EditorPage() {
  const t = useT()
  const data = useDebounce(useCvStore((state) => state.data))
  const { paper, template, lang, set } = usePrefs()
  const doc = useMemo(
    () => <CvDocument data={data} template={template} paper={paper} lang={lang} />,
    [data, template, paper, lang],
  )

  return (
    <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
      <DataPage />
      <div className="flex flex-col gap-3 lg:h-[calc(100vh-7rem)]">
        <div className="flex flex-wrap gap-2">
          <select value={template} onChange={(e) => set({ template: e.target.value as Template })} className={select}>
            <option value="modern">Modern</option>
            <option value="ats">ATS</option>
          </select>
          <select value={paper} onChange={(e) => set({ paper: e.target.value as Paper })} className={select}>
            {Object.keys(papers).map((p) => <option key={p}>{p}</option>)}
          </select>
          <PDFDownloadLink key={template + paper + lang} document={doc} fileName="cv.pdf"
            className="ml-auto rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white">
            {t('Unduh PDF', 'Download PDF')}
          </PDFDownloadLink>
        </div>
        <PdfPreview doc={doc} />
      </div>
    </div>
  )
}