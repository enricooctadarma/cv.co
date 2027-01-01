import { useEffect, useState } from 'react'

export function Typing({ texts }: { texts: string[] }) {
  const [step, setStep] = useState(0)
  const hold = 20
  let position = step % texts.reduce((sum, x) => sum + x.length * 2 + hold, 0)
  let index = 0
  while (position >= texts[index].length * 2 + hold) position -= texts[index++].length * 2 + hold
  const text = texts[index]
  const length = position <= text.length ? position : Math.min(text.length, text.length * 2 + hold - position)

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