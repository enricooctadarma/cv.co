import { useMemo, useState } from 'react'
import PdfPreview from '../components/PdfPreview'
import StylePanel from '../components/StylePanel'
import ViewToggle, { type View } from '../components/ViewToggle'
import { useDebounce } from '../hooks/useDebounce'
import CvDocument, { type Template } from '../pdf/CvDocument'
import { useCvStore } from '../store/useCvStore'
import { papers, usePrefs, type Paper } from '../store/usePrefs'
import DataPage from './DataPage'

const select = 'border border-slate-200 bg-white px-3 py-2 text-sm'

export default function EditorPage() {
  const [view, setView] = useState<View>('edit')
  const data = useDebounce(useCvStore((state) => state.data))
  const { paper, template, lang, line, styles, set } = usePrefs()
  const style = useDebounce(JSON.stringify([styles, line]), 300)
  const doc = useMemo(() => <CvDocument data={data} template={template} paper={paper} lang={lang} />, [data, template, paper, lang, style])

  return (
    <>
      <ViewToggle view={view} onChange={setView} />
      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className={view === 'edit' ? 'min-w-0' : 'hidden lg:block'}><DataPage /></div>
        <div className={`min-w-0 flex-col gap-3 lg:flex lg:h-[calc(100vh-7rem)] ${view === 'preview' ? 'flex' : 'hidden'}`}>
          <div className="flex flex-wrap gap-2">
            <select value={template} onChange={(e) => set({ template: e.target.value as Template })} className={select}>
              <option value="resume">Resume</option>
              <option value="modern">Modern</option>
              <option value="ats">ATS</option>
            </select>
            <select value={paper} onChange={(e) => set({ paper: e.target.value as Paper })} className={select}>
              {Object.keys(papers).map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          {template === 'resume' && <StylePanel />}
          <PdfPreview doc={doc} />
        </div>
      </div>
    </>
  )
}