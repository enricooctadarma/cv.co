// Nilai yang bukan format YYYY-MM dicetak apa adanya, bukan "Invalid Date"
export const formatMonth = (value: string, locale: string) =>
  /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
    ? new Date(`${value}-01T00:00`).toLocaleDateString(locale, { month: 'short', year: 'numeric' })
    : value