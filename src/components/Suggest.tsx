import { useState, type ComponentProps, type KeyboardEvent } from 'react'

export default function Suggest({ options, ...props }: ComponentProps<'input'> & { options?: readonly string[] }) {
  const [query, setQuery] = useState<string | null>(null)
  const [active, setActive] = useState(-1)
  const text = query?.toLowerCase() ?? ''
  const shown = query === null ? [] : (options ?? []).filter((o) => o.toLowerCase().includes(text) || options?.includes(query))
  const close = () => { setQuery(null); setActive(-1) }

  const pick = (input: HTMLInputElement, value: string) => {
    // Lewat setter asli supaya onChange React dan react-hook-form ikut terpanggil
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    close()
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!shown.length) return
    if (e.key === 'Escape') close()
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : shown.length - 1) + shown.length) % shown.length)
    }
    if (e.key === 'Enter' && shown[active]) { e.preventDefault(); pick(e.currentTarget, shown[active]) }
  }

  return (
    <div className="relative">
      <input {...props} autoComplete="off"
        onFocus={(e) => setQuery(e.target.value)}
        onClick={(e) => setQuery(e.currentTarget.value)}
        onInput={(e) => { setQuery(e.currentTarget.value); setActive(-1) }}
        onBlur={(e) => { props.onBlur?.(e); close() }}
        onKeyDown={onKey} />
      {shown.length > 0 && (
        <div className="absolute inset-x-0 top-full z-10 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
          {shown.map((o, i) => (
            <button key={o} type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => pick(e.currentTarget.closest('.relative')!.querySelector('input')!, o)}
              className={`block w-full px-3 py-2 text-left text-sm font-normal text-slate-700 hover:bg-slate-100 ${i === active ? 'bg-slate-100' : ''}`}>
              {o}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}