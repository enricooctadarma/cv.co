import { useEffect, useState } from 'react'

export function Typing({ text }: { text: string }) {
  const [step, setStep] = useState(0)
  const hold = 20
  const cycle = text.length * 2 + hold
  const position = step % cycle
  const length = position <= text.length ? position : Math.min(text.length, cycle - position)

  useEffect(() => {
    const timer = window.setInterval(() => setStep((s) => s + 1), 110)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <span aria-label={text}>
      <span aria-hidden>{text.slice(0, length)}</span>
      <span aria-hidden className="caret">|</span>
    </span>
  )
}

export function Rotating({ lines }: { lines: string[] }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((i) => i + 1), 3500)
    return () => window.clearInterval(timer)
  }, [])

  return <span key={index % lines.length} className="swap-in block">{lines[index % lines.length]}</span>
}