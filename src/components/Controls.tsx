import Select from './Select'
import { Link } from 'react-router'
import { useT } from '../i18n'
import { usePrefs } from '../store/usePrefs'

export function LangSwitch() {
  const { lang, set } = usePrefs()
  return (
    <Select aria-label={lang === 'id' ? 'Bahasa' : 'Language'} value={lang} onChange={(e) => set({ lang: e.target.value as 'id' | 'en' })}
      className="h-8 cursor-pointer rounded-full border border-slate-200 bg-white px-2 text-xs font-bold text-slate-700">
      <option value="id">ID</option>
      <option value="en">EN</option>
    </Select>
  )
}

export function ThemeSwitch() {
  const t = useT()
  const { theme, set } = usePrefs()
  const dark = theme === 'dark'
  const title = dark ? t('Mode terang', 'Light mode') : t('Mode gelap', 'Dark mode')
  return (
    <button type="button" title={title} aria-label={title} onClick={() => set({ theme: dark ? 'light' : 'dark' })}
      className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-600">
      <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {dark
          ? <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" />
          : <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />}
      </svg>
    </button>
  )
}

export function Footer() {
  const t = useT()
  return (
    <footer className="p-6 text-center text-xs text-slate-500">
      © {new Date().getFullYear()} All rights reserved. Built by Enrico Octadarma.{' '}
      <Link to="/syarat" className="underline">{t('Harga, Syarat & Refund', 'Pricing, Terms & Refunds')}</Link>{' · '}
      <Link to="/privasi" className="underline">{t('Kebijakan Privasi', 'Privacy Policy')}</Link>
    </footer>
  )
}