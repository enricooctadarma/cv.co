import { useSettings } from '../store/useSettings'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useT } from '../i18n'

const colors = ['#0f766e', '#14b8a6', '#99f6e4', '#f59e0b', '#fcd34d']

// Efek berhasil satu layar penuh: ledakan, hujan konfeti, dan angka yang naik
export default function Celebration({ onClose }: { onClose: () => void }) {
  const t = useT()
  const { starter } = useSettings()
  const [count, setCount] = useState(0)

  useEffect(() => {
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const done = Math.min(1, Math.max(0, (now - start) / 1200))
      setCount(Math.round(starter * (1 - (1 - done) ** 3)))
      if (done < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [starter])

  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-slate-900/75 p-4 backdrop-blur-sm">
      <style>{`@keyframes fall{to{transform:translateY(112vh) rotate(720deg)}}
        @keyframes burst{to{transform:translate(var(--x),var(--y)) rotate(540deg);opacity:0}}
        @keyframes pop{from{transform:scale(.4);opacity:0}}
        @keyframes draw{to{stroke-dashoffset:0}}
        @keyframes wave{from{transform:scale(.3);opacity:.9}to{transform:scale(4);opacity:0}}
        @media (prefers-reduced-motion:reduce){.confetti{display:none}}`}</style>
      {Array.from({ length: 70 }, (_, i) => (
        <span key={`f${i}`} aria-hidden className="confetti absolute -top-4 h-3 w-2"
          style={{ left: `${(i * 37) % 100}%`, background: colors[i % 5], animation: `fall ${2.2 + (i % 7) * 0.35}s ${(i % 14) * 0.15}s linear both` }} />
      ))}
      {Array.from({ length: 40 }, (_, i) => {
        const angle = (i / 40) * Math.PI * 2
        const far = 150 + (i % 4) * 55
        return (
          <span key={`b${i}`} aria-hidden className="confetti absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-sm"
            style={{ background: colors[i % 5], '--x': `${Math.cos(angle) * far}px`, '--y': `${Math.sin(angle) * far}px`, animation: 'burst 1.1s ease-out both' } as React.CSSProperties} />
        )
      })}
      <span aria-hidden className="confetti absolute h-40 w-40 rounded-full border-4 border-amber-300" style={{ animation: 'wave 1s ease-out both' }} />

      <div role="dialog" aria-modal="true" aria-label={t('Klaim berhasil', 'Claim successful')}
        className="relative w-full max-w-xs rounded-3xl bg-white p-8 text-center text-slate-800 shadow-2xl"
        style={{ animation: 'pop .5s cubic-bezier(.2,1.5,.4,1)' }}>
        <svg aria-hidden viewBox="0 0 52 52" className="mx-auto h-20 w-20" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="26" cy="26" r="24" fill="#0d9488" />
          <path d="M15 27l8 8 15-17" stroke="#fff" strokeWidth="5" strokeDasharray="40" strokeDashoffset="40" style={{ animation: 'draw .5s .3s ease-out forwards' }} />
        </svg>
        <p className="mt-4 text-sm font-bold">{t('Klaim berhasil!', 'Claim successful!')}</p>
        <p className="mt-1 text-5xl font-bold tabular-nums text-teal-700">+{count}</p>
        <p className="mt-2 text-sm text-slate-500">{t('Token sudah masuk ke saldomu.', 'The tokens are in your balance.')}</p>
        <button type="button" autoFocus onClick={onClose} className="mt-5 w-full rounded-xl bg-teal-700 py-3 font-bold text-white">{t('Mulai berkarya', 'Start creating')}</button>
      </div>
    </div>,
    document.body,
  )
}