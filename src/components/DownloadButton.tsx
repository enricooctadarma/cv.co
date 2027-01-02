import { pdf } from '@react-pdf/renderer'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import { auth } from '../firebase'
import { useT } from '../i18n'
import PdfPreview from './PdfPreview'
import { toast } from './Feedback'

type Props = { doc: Parameters<typeof pdf>[0]; fileName: string; missing?: string }

export default function DownloadButton({ doc, fileName, missing }: Props) {
  const t = useT()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(false)

  const download = async () => {
    setBusy(true)
    try {
      const blob = await pdf(doc).toBlob()
      const res = await fetch('/api/wallet', {
        method: 'POST',
        headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ doc: window.location.pathname }),
      })
      if (res.status === 402) {
        toast(t('Token tidak cukup. Top up dulu.', 'Not enough tokens. Top up first.'), 'error')
        navigate('/token')
        return
      }
      if (!res.ok) throw new Error(String(res.status))
      const url = URL.createObjectURL(blob)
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
      <div className="flex gap-2">
        <button type="button" onClick={() => setPreview(true)} className="border border-slate-200 bg-white px-4 py-2 text-sm lg:hidden">
          {t('Pratinjau', 'Preview')}
        </button>
        <button type="button" onClick={download} disabled={!!missing || busy}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
          {busy ? t('Menyiapkan...', 'Preparing...') : t('Unduh PDF (10 token)', 'Download PDF (10 tokens)')}
        </button>
      </div>
      {missing && <p className="text-xs text-amber-600">{missing}</p>}
      {preview && createPortal(
        <div className="fixed inset-0 z-30 grid place-items-center bg-slate-900/60 p-3" onMouseDown={(e) => e.target === e.currentTarget && setPreview(false)}>
          <div role="dialog" aria-modal="true" aria-label={t('Pratinjau', 'Preview')} className="flex h-[92vh] w-full max-w-3xl flex-col gap-3 rounded-2xl bg-white p-3 text-slate-800">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">{t('Pratinjau', 'Preview')}</h2>
              <button type="button" onClick={() => setPreview(false)} className="border border-slate-200 px-3 py-1.5 text-sm">{t('Tutup', 'Close')}</button>
            </div>
            <PdfPreview doc={doc} />
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}