import * as pdfjs from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import { fetchPdf, type PdfRequest } from '../pdf/request'

pdfjs.GlobalWorkerOptions.workerSrc = worker

function watermark(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate(-Math.PI / 5)
  ctx.font = 'bold 90px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(15, 118, 110, 0.14)'
  for (const y of [-500, 0, 500]) ctx.fillText('PRATINJAU CV.Enrico', 0, y)
}

export default function PdfPreview({ request }: { request: PdfRequest }) {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  const shown = useRef('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const key = JSON.stringify(request)

  // Pratinjau yang sedang tersembunyi (mode edit di HP) tidak perlu meminta ke server
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || shown.current === key) return
    const abort = new AbortController()
    const run = async () => {
      setBusy(true)
      setFailed(false)
      const res = await fetchPdf(JSON.parse(key), 'preview', abort.signal)
      if (!res.ok) throw new Error(String(res.status))
      const task = pdfjs.getDocument({ data: await res.arrayBuffer() })
      const file = await task.promise
      const pages: HTMLCanvasElement[] = []
      for (let n = 1; n <= file.numPages; n++) {
        const page = await file.getPage(n)
        const viewport = page.getViewport({ scale: 2 })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        canvas.className = 'w-full bg-white shadow select-none'
        await page.render({ canvas, viewport }).promise
        watermark(canvas)
        pages.push(canvas)
      }
      await task.destroy()
      if (abort.signal.aborted) return
      box.current?.replaceChildren(...pages)
      shown.current = key
      setBusy(false)
    }
    // Jeda supaya server tidak dipanggil di setiap ketikan
    const timer = window.setTimeout(() => run().catch((e) => {
      if (abort.signal.aborted) return
      console.error(e)
      setBusy(false)
      setFailed(true)
    }), 700)
    return () => { window.clearTimeout(timer); abort.abort() }
  }, [key, visible])

  return (
    <div className="flex h-[80vh] flex-col gap-2 print:hidden lg:h-auto lg:min-h-0 lg:flex-1">
      {(busy || failed) && (
        <p className={`text-xs ${failed ? 'text-amber-600' : 'text-slate-500'}`}>
          {failed ? t('Pratinjau gagal dimuat. Ubah isi atau muat ulang halaman.', 'Preview failed to load. Edit something or reload the page.') : t('Memperbarui pratinjau...', 'Updating preview...')}
        </p>
      )}
      <div ref={box} onContextMenu={(e) => e.preventDefault()} className="min-h-0 flex-1 space-y-4 overflow-auto rounded-2xl bg-slate-200 p-5" />
    </div>
  )
}