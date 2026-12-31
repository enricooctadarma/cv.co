import { pdf } from '@react-pdf/renderer'
import * as pdfjs from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useEffect, useRef } from 'react'

pdfjs.GlobalWorkerOptions.workerSrc = worker

export default function PdfPreview({ doc }: { doc: Parameters<typeof pdf>[0] }) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      const blob = await pdf(doc).toBlob()
      const task = pdfjs.getDocument({ data: await blob.arrayBuffer() })
      const file = await task.promise
      const pages: HTMLCanvasElement[] = []
      for (let n = 1; n <= file.numPages; n++) {
        const page = await file.getPage(n)
        const viewport = page.getViewport({ scale: 2 })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        canvas.className = 'w-full bg-white shadow'
        await page.render({ canvas, viewport }).promise
        pages.push(canvas)
      }
      if (!cancelled) box.current?.replaceChildren(...pages)
      await task.destroy()
    }
    run().catch(console.error)
    return () => { cancelled = true }
  }, [doc])

return <div ref={box} className="h-[80vh] space-y-4 overflow-auto rounded-2xl bg-slate-200 p-5 lg:h-auto lg:min-h-0 lg:flex-1" />}