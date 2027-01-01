import { useRef, type ChangeEvent, type PointerEvent } from 'react'

export default function SignaturePad({ value, onChange }: { value?: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const ctx = () => ref.current!.getContext('2d')!
  const point = (e: PointerEvent) => {
    const box = ref.current!.getBoundingClientRect()
    return [(e.clientX - box.left) * (400 / box.width), (e.clientY - box.top) * (150 / box.height)] as const
  }
  const save = () => onChange(ref.current!.toDataURL())
  const clear = () => { ctx().clearRect(0, 0, 400, 150); onChange('') }
  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const img = await createImageBitmap(file)
    const scale = Math.min(400 / img.width, 150 / img.height)
    ctx().clearRect(0, 0, 400, 150)
    ctx().drawImage(img, 0, 0, img.width * scale, img.height * scale)
    save()
  }

  return (
    <div className="space-y-2 rounded-lg border bg-white p-3 text-sm">
      <p className="font-bold">Tanda tangan</p>
      <canvas ref={ref} width={400} height={150} className="w-full touch-none rounded border border-dashed"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const c = ctx(); c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(...point(e)) }}
        onPointerMove={(e) => { if (e.buttons !== 1) return; ctx().lineTo(...point(e)); ctx().stroke() }}
        onPointerUp={save} />
      {value && <img src={value} alt="Tanda tangan tersimpan" className="h-12" />}
      <div className="flex gap-3">
        <input type="file" accept="image/*" onChange={upload} />
        <button type="button" onClick={clear} className="ml-auto text-red-600">Hapus</button>
      </div>
    </div>
  )
}