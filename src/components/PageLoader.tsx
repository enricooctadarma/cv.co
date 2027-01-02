import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { useT } from '../i18n'

const DURATION = 1000 // lama loading tiap pindah halaman, dalam milidetik
const lines = ['w-1/2', 'w-full', 'w-5/6', 'w-full', 'w-2/3']

// Ciri khas: selembar CV yang sedang ditulis baris demi baris
export function PageLoader() {
  const t = useT()
  return (
    <div role="status" className="grid min-h-[60vh] place-items-center">
      <style>{`@keyframes write{0%{scale:0 1}45%,80%{scale:1 1}100%{scale:1 1;opacity:.2}}`}</style>
      <div className="flex flex-col items-center gap-4">
        <div aria-hidden className="paper relative h-28 w-20 rounded-md bg-white p-3 shadow-lg">
          <span className="absolute right-0 top-0 h-5 w-5 rounded-bl-md rounded-tr-md bg-teal-600" />
          <div className="mt-5 space-y-2">
            {lines.map((width, i) => (
              <div key={i} className={`h-1.5 origin-left rounded-full ${width} ${i ? 'bg-slate-300' : 'bg-teal-700'}`}
                style={{ animation: `write 1.1s ${i * 0.09}s ease-in-out infinite both` }} />
            ))}
          </div>
        </div>
        <p className="text-sm font-bold text-slate-700">CV.Enrico</p>
        <span className="sr-only">{t('Memuat halaman', 'Loading page')}</span>
      </div>
    </div>
  )
}

// Menutup layar sebentar setiap pindah halaman
export default function RouteLoader() {
  const { pathname } = useLocation()
  // Ganti nama dokumen mengubah alamat, tapi halamannya tetap sama
  const page = /^\/(cv|surat)\//.test(pathname) ? pathname.split('/')[1] + pathname.slice(-8) : pathname
  const [shown, setShown] = useState('')

  useEffect(() => {
    window.scrollTo(0, 0)
    const timer = window.setTimeout(() => setShown(page), DURATION)
    return () => window.clearTimeout(timer)
  }, [page])

  if (shown === page) return null
  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-slate-100">
      <PageLoader />
    </div>
  )
}