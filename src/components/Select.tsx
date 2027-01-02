import { Children, isValidElement, useEffect, useId, useRef, type OptionHTMLAttributes, type ReactNode } from 'react'

type Props = {
  value: string | number
  onChange: (e: { target: { value: string } }) => void
  children: ReactNode
  className?: string
  'aria-label'?: string
  small?: boolean
}

export default function Select({ value, onChange, children, className = '', 'aria-label': ariaLabel, small }: Props) {
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  // Baca daftar <option> yang sama seperti <select> biasa
  const options = Children.toArray(children).flatMap((child) => {
    if (!isValidElement<OptionHTMLAttributes<HTMLOptionElement>>(child) || child.props.disabled) return []
    const text = Children.toArray(child.props.children).join('')
    return [{ value: String(child.props.value ?? text), text }]
  })
  const current = options.find((o) => o.value === String(value))

  // Tutup kalau halaman atau modal di belakangnya di-scroll
  useEffect(() => {
    const close = (e: Event) => {
      if (e.target !== list.current && list.current?.matches(':popover-open')) list.current.hidePopover()
    }
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [])

  // Posisikan daftar menimpa halaman; buka ke atas kalau ruang di bawah sempit
  const place = (trigger: HTMLElement) => {
    const r = trigger.getBoundingClientRect()
    const below = window.innerHeight - r.bottom - 12
    const up = below < 100 && r.top > below
    const onLeft = r.left < window.innerWidth / 2
    Object.assign(list.current!.style, {
      top: up ? 'auto' : `${r.bottom + 4}px`,
      bottom: up ? `${window.innerHeight - r.top + 4}px` : 'auto',
      left: onLeft ? `${r.left}px` : 'auto',
      right: onLeft ? 'auto' : `${document.documentElement.clientWidth - r.right}px`,
      minWidth: `${r.width}px`,
      maxHeight: `${Math.min(240, up ? r.top - 12 : below)}px`,
    })
  }

  return (
    <div className={className.includes('w-full') ? 'mt-1.5 w-full' : 'inline-block'}>
      <button type="button" popoverTarget={id} aria-label={ariaLabel} onClick={(e) => place(e.currentTarget)}
        className={`flex w-full cursor-pointer items-center justify-between border border-slate-200 bg-white font-medium text-slate-800 ${small ? 'gap-1.5 rounded-lg px-2 py-1 text-xs' : 'gap-2 rounded-xl px-3 py-2 text-sm'}`}>
        <span className="truncate">{current?.text ?? '-'}</span>
        <span aria-hidden className="text-xs text-slate-400">▼</span>
      </button>
      <div ref={list} id={id} popover="auto" onKeyDown={(e) => e.key === 'Escape' && e.stopPropagation()}
        className="fixed inset-auto m-0 w-max max-w-[80vw] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
        {options.map((o) => (
          <button key={o.value} type="button" onClick={() => { list.current!.hidePopover(); onChange({ target: { value: o.value } }) }}
            className={`block w-full cursor-pointer rounded-xl px-3 py-2 text-left text-sm font-medium ${o.value === String(value) ? 'bg-teal-50 text-slate-900' : 'text-slate-700 hover:bg-slate-100'}`}>
            {o.text}
          </button>
        ))}
      </div>
    </div>
  )
}