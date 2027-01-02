import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import { useT } from '../i18n'

type Toast = { id: string; text: string; type: 'success' | 'error' | 'info' }
type Dialog = { title: string; value?: string; danger?: boolean; phrase?: string; done: (result: string | null) => void }

const useFeedback = create<{ toasts: Toast[]; dialog: Dialog | null }>()(() => ({ toasts: [], dialog: null }))

export function toast(text: string, type: Toast['type'] = 'success') {
  const id = crypto.randomUUID()
  useFeedback.setState((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, type }] }))
  window.setTimeout(() => useFeedback.setState((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 2000)
}

const ask = (dialog: Omit<Dialog, 'done'>) =>
  new Promise<string | null>((done) => {
    useFeedback.getState().dialog?.done(null)
    useFeedback.setState({ dialog: { ...dialog, done } })
  })

export const confirmDialog = async (title: string, danger = false) => (await ask({ title, danger })) !== null
export const confirmDelete = async (title: string, phrase: string) => (await ask({ title, danger: true, phrase })) !== null
export const promptDialog = async (title: string, value = '') => (await ask({ title, value }))?.trim() || null

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  // Kunci scroll halaman selama modal terbuka
  useEffect(() => {
    const root = document.documentElement
    const before = root.style.overflow
    root.style.overflow = 'hidden'
    return () => { root.style.overflow = before }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-40 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 text-slate-800 shadow-2xl">
        <h2 className="mb-4 break-words text-lg font-bold">{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  )
}

function DialogBox({ dialog }: { dialog: Dialog }) {
  const t = useT()
  const [value, setValue] = useState(dialog.value ?? '')
  const [checked, setChecked] = useState(false)
  const [typed, setTyped] = useState('')
  const [wait, setWait] = useState(dialog.phrase ? 5 : 0)
  useEffect(() => {
    if (!wait) return
    const timer = window.setTimeout(() => setWait(wait - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [wait])
  const locked = !!dialog.phrase && (!checked || wait > 0 || typed.trim() !== dialog.phrase.trim())
  const close = (result: string | null) => {
    useFeedback.setState({ dialog: null })
    dialog.done(result)
  }

  return (
    <Modal title={dialog.title} onClose={() => close(null)}>
      <form onSubmit={(e) => { e.preventDefault(); if (!locked) close(value) }} className="space-y-4">
        {dialog.value !== undefined && (
          <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
        )}
        {dialog.phrase && (
          <div className="space-y-3 text-sm">
            <label className="flex gap-2"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />{t('Saya paham ini tidak bisa dibatalkan', 'I understand this cannot be undone')}</label>
            <label className="block">{t('Ketik', 'Type')} <b>{dialog.phrase}</b>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
            </label>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => close(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">{t('Batal', 'Cancel')}</button>
          <button type="submit" disabled={locked} className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-40 ${dialog.danger ? 'bg-red-600' : 'bg-teal-700'}`}>
            {wait > 0 ? `${t('Tunggu', 'Wait')} ${wait}` : dialog.danger ? t('Ya, lanjutkan', 'Yes, continue') : t('Simpan', 'Save')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

const tones = {
  success: { color: '#10b981', path: 'M5 12.5l4.5 4.5L19 7.5' },
  error: { color: '#ef4444', path: 'M7 7l10 10M17 7L7 17' },
  info: { color: '#0ea5e9', path: 'M12 11v6M12 7h.01' },
}

export default function Feedback() {
  const { toasts, dialog } = useFeedback()

  return (
    <>
      {dialog && <DialogBox dialog={dialog} />}
      <div role="status" className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((x) => (
          <div key={x.id} className="toast relative flex max-w-xs items-center gap-2 overflow-hidden rounded-lg border border-slate-200 bg-white py-2 pl-2.5 pr-3.5 text-slate-800 shadow-lg">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-white" style={{ background: tones[x.type].color }}>
              <svg aria-hidden viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d={tones[x.type].path} /></svg>
            </span>
            <p className="min-w-0 text-xs font-medium">{x.text}</p>
            <span className="toast-bar absolute bottom-0 left-0 h-0.5" style={{ background: tones[x.type].color }} />
          </div>
        ))}
      </div>
    </>
  )
}