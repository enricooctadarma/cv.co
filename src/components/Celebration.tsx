import { useT } from '../i18n'

const colors = ['#0d9488', '#f59e0b', '#ec4899', '#6366f1', '#10b981']

export default function Celebration({ onClose }: { onClose: () => void }) {
  const t = useT()
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-slate-900/70 p-4">
      <style>{`@keyframes fall{to{transform:translateY(110vh) rotate(720deg)}}@keyframes pop{from{transform:scale(.6);opacity:0}}
        @media (prefers-reduced-motion:reduce){.confetti{display:none}}`}</style>
      {Array.from({ length: 60 }, (_, i) => (
        <span key={i} aria-hidden className="confetti absolute -top-4 h-3 w-2"
          style={{ left: `${(i * 37) % 100}%`, background: colors[i % 5], animation: `fall ${2 + (i % 7) * 0.35}s ${(i % 10) * 0.12}s linear both` }} />
      ))}
      <div className="relative w-full max-w-xs rounded-3xl bg-white p-8 text-center text-slate-800 shadow-2xl" style={{ animation: 'pop .4s ease-out' }}>
        <p className="text-5xl">🎉</p>
        <p className="mt-3 text-4xl font-bold text-teal-700">+100 token</p>
        <p className="mt-2 text-sm text-slate-500">{t('Cukup untuk 10 unduhan. Selamat berkarya!', 'Enough for 10 downloads. Have fun!')}</p>
        <button type="button" onClick={onClose} className="mt-5 w-full rounded-xl bg-teal-700 py-3 font-medium text-white">{t('Mulai', "Let's go")}</button>
      </div>
    </div>
  )
}