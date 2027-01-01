export type Run = { text: string; bold?: boolean; italic?: boolean; underline?: boolean }

// **tebal**, *miring*, __garis bawah__, boleh digabung
const pattern = /(\*\*\*|\*\*|__|\*)(?=\S)([\s\S]*?\S)\1/

export function parseRich(text: string, base: Omit<Run, 'text'> = {}): Run[] {
  const m = pattern.exec(text)
  if (!m) return text ? [{ ...base, text }] : []
  const [all, mark, inner] = m
  const next = { ...base }
  if (mark === '**' || mark === '***') next.bold = true
  if (mark === '*' || mark === '***') next.italic = true
  if (mark === '__') next.underline = true
  return [
    ...parseRich(text.slice(0, m.index), base),
    ...parseRich(inner, next),
    ...parseRich(text.slice(m.index + all.length), base),
  ]
}
