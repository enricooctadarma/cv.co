// Nilai yang bukan format YYYY-MM dicetak apa adanya, bukan "Invalid Date"
export const formatMonth = (value: string, locale: string) =>
  /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
    ? new Date(`${value}-01T00:00`).toLocaleDateString(locale, { month: 'short', year: 'numeric' })
    : value

// Sertifikat: rentang kalau dua-duanya diisi, satu bulan kalau hanya satu, atau teks periode lama
export const certDate = (c: { start?: string; end?: string; year?: string }, locale: string) =>
  [c.start, c.end].filter(Boolean).map((m) => formatMonth(m!, locale)).join(' – ') || c.year || ''