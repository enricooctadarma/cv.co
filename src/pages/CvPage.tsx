import { PDFDownloadLink, PDFViewer } from '@react-pdf/renderer'
import { useState } from 'react'
import CvDocument, { type Template } from '../pdf/CvDocument'
import { useCvStore } from '../store/useCvStore'

export default function CvPage() {
  const data = useCvStore((state) => state.data)
  const [template, setTemplate] = useState<Template>('modern')

  if (!data.fullName.trim()) return <p>Isi dulu nama lengkap di halaman Data Saya.</p>

  const doc = <CvDocument data={data} template={template} />

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">CV</h1>
      <div className="flex flex-wrap items-center gap-3">
        <select value={template} onChange={(e) => setTemplate(e.target.value as Template)} className="rounded-lg border bg-white p-2">
          <option value="modern">Modern (dua kolom, dengan foto)</option>
          <option value="ats">ATS (satu kolom, polos)</option>
        </select>
        <PDFDownloadLink key={template} document={doc} fileName={`CV - ${data.fullName}.pdf`} className="rounded-lg bg-teal-700 px-4 py-2 text-white">
          Unduh PDF
        </PDFDownloadLink>
      </div>
      <PDFViewer key={template} className="h-[80vh] w-full">{doc}</PDFViewer>
    </div>
  )
}