import { useT } from '../i18n'
import { toast } from './Feedback'
import { useRef, type ChangeEvent, type PointerEvent } from 'react'

export default function SignaturePad({ value, onChange }: { value?: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const t = useT()
  const drawn = useRef(false)
  const ctx = () => ref.current!.getContext('2d')!
  const point = (e: PointerEvent) => {
    const box = ref.current!.getBoundingClientRect()
    return [(e.clientX - box.left) * (400 / box.width), (e.clientY - box.top) * (150 / box.height)] as const
  }
  const save = () => onChange(ref.current!.toDataURL())
  const clear = () => { ctx().clearRect(0, 0, 400, 150); onChange(''); toast(t('Tanda tangan dihapus', 'Signature removed')) }
  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    try {
      const img = await createImageBitmap(file)
      const scale = Math.min(400 / img.width, 150 / img.height)
      ctx().clearRect(0, 0, 400, 150)
      ctx().drawImage(img, 0, 0, img.width * scale, img.height * scale)
      save()
      toast(t('Tanda tangan diunggah', 'Signature uploaded'))
    } catch {
      toast(t('File gambar tidak bisa dibaca', 'Could not read that image'), 'error')
    } finally {
      input.value = ''
    }
  }

  return (
    <div className="space-y-2 rounded-lg border bg-white p-3 text-sm">
      <p className="font-bold">{t('Tanda tangan', 'Signature')}</p>
      <canvas ref={ref} width={400} height={150} className="w-full touch-none rounded border border-dashed"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const c = ctx(); c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(...point(e)) }}
        onPointerMove={(e) => { if (e.buttons !== 1) return; ctx().lineTo(...point(e)); ctx().stroke(); drawn.current = true }}
        // Sekadar ketuk tidak boleh menimpa tanda tangan yang tersimpan
        onPointerUp={() => { if (drawn.current) save(); drawn.current = false }} />
      {value && <img src={value} alt={t('Tanda tangan tersimpan', 'Saved signature')} className="h-12" />}
      <div className="flex gap-3">
        <input type="file" accept="image/*" onChange={upload} />
        <button type="button" onClick={clear} className="ml-auto text-red-600">{t('Hapus', 'Remove')}</button>
      </div>
    </div>
  )
}