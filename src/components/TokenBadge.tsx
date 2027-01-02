import { useEffect, useState } from 'react'
import { Link } from 'react-router'

// Saldo di header: angkanya naik dan menyala saat halaman dimuat dan saat saldo berubah
export default function TokenBadge({ balance }: { balance: number }) {
  const [shown, setShown] = useState(0)

  useEffect(() => {
    const from = shown
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const done = Math.min(1, Math.max(0, (now - start) / 900))
      setShown(Math.round(from + (balance - from) * done))
      if (done < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [balance])

  return (
    <Link key={balance} to="/token" aria-label={`${balance} token`}
      className="bump whitespace-nowrap rounded-full border border-teal-600 px-3 py-1 text-xs font-bold tabular-nums">
      {shown} token
    </Link>
  )
}