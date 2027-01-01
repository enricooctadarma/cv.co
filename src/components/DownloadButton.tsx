import { pdf } from '@react-pdf/renderer'
import { useState } from 'react'
import { useT } from '../i18n'
import { toast } from './Feedback'

type Props = { doc: Parameters<typeof pdf>[0]; fileName: string; missing?: string }

export default function DownloadButton({ doc, fileName, missing }: Props) {
  const t = useT()
  const [busy, setBusy] = useState(false)

  const download = async () => {
    setBusy(true)
    try {
      const url = URL.createObjectURL(await pdf(doc).toBlob())
      const link = document.createElement('a')
      link.href = url
      link.download = fileName.replace(/[\\/:*?"<>|]/g, '-')
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 10000)
      toast(t('PDF diunduh', 'PDF downloaded'))
    } catch (e) {
      console.error(e)
      toast(t('Gagal membuat PDF. Coba lagi.', 'Failed to create the PDF. Try again.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={download} disabled={!!missing || busy}
        className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
        {busy ? t('Menyiapkan...', 'Preparing...') : t('Unduh PDF', 'Download PDF')}
      </button>
      {missing && <p className="text-xs text-amber-600">{missing}</p>}
    </div>
  )
}