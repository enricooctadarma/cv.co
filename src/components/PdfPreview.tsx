import { cloneElement, type ReactElement } from 'react'
import { pdf } from '@react-pdf/renderer'
import * as pdfjs from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useEffect, useRef } from 'react'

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

export default function PdfPreview({ doc }: { doc: Parameters<typeof pdf>[0] }) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      const blob = await pdf(cloneElement(doc as ReactElement<{ watermark?: boolean }>, { watermark: true }) as typeof doc).toBlob()
      const task = pdfjs.getDocument({ data: await blob.arrayBuffer() })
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
      if (!cancelled) box.current?.replaceChildren(...pages)
      await task.destroy()
    }
    run().catch(console.error)
    return () => { cancelled = true }
  }, [doc])

  return <div ref={box} onContextMenu={(e) => e.preventDefault()} className="h-[80vh] space-y-4 overflow-auto rounded-2xl bg-slate-200 p-5 print:hidden lg:h-auto lg:min-h-0 lg:flex-1" />
}