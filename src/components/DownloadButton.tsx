import { useSettings } from '../store/useSettings'
import { pdf } from '@react-pdf/renderer'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { auth } from '../firebase'
import { useT } from '../i18n'
import { toast } from './Feedback'

type Props = { doc: Parameters<typeof pdf>[0]; fileName: string; missing?: string }

export default function DownloadButton({ doc, fileName, missing }: Props) {
  const t = useT()
  const { cost } = useSettings()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)

  const download = async () => {
    setBusy(true)
    try {
      const blob = await pdf(doc).toBlob()
      const res = await fetch('/api/wallet', {
        method: 'POST',
        headers: { Authorization: `Bearer ${await auth.currentUser!.getIdToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ doc: window.location.pathname.slice(-8) }),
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
      auth.currentUser?.getIdToken().then((token) => fetch('/api/report', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ downloadError: String(e) }),
      })).catch(console.error)
      toast(t('Gagal membuat PDF. Coba lagi.', 'Failed to create the PDF. Try again.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button type="button" onClick={download} disabled={!!missing || busy}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
          {busy ? t('Menyiapkan...', 'Preparing...') : t(`Unduh PDF (${cost} token)`, `Download PDF (${cost} tokens)`)}
        </button>
      </div>
      {missing && <p className="text-xs text-amber-600">{missing}</p>}
    </div>
  )
}