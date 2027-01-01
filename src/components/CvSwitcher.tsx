import { useT } from '../i18n'
import { maxCv, useCvStore } from '../store/useCvStore'

const button = 'border border-slate-200 bg-white px-3 py-2 text-sm disabled:opacity-40'

export default function CvSwitcher() {
  const t = useT()
  const { id, name, others, open, add, rename, remove } = useCvStore()
  const all = [{ id, name }, ...others].sort((a, b) => a.name.localeCompare(b.name))
  const full = all.length >= maxCv

  const ask = (text: string, initial: string) => window.prompt(text, initial)?.trim()
  const create = (copy: boolean) => {
    const next = ask(t('Nama CV baru (misalnya: CV Frontend)', 'New CV name (e.g. Frontend CV)'), `CV ${all.length + 1}`)
    if (next) add(next, copy)
  }

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <select aria-label={t('Pilih CV', 'Choose CV')} value={id} onChange={(e) => open(e.target.value)} className={`${button} font-semibold`}>
        {all.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <button type="button" disabled={full} onClick={() => create(false)} className={button}>+ {t('Baru', 'New')}</button>
      <button type="button" disabled={full} onClick={() => create(true)} className={button}>{t('Duplikat', 'Duplicate')}</button>
      <button type="button" className={button}
        onClick={() => { const next = ask(t('Ganti nama CV', 'Rename CV'), name); if (next) rename(next) }}>
        {t('Ganti nama', 'Rename')}
      </button>
      <button type="button" disabled={!others.length} className={`${button} text-red-600`}
        onClick={() => window.confirm(t(`Hapus "${name}"?`, `Delete "${name}"?`)) && remove()}>
        {t('Hapus', 'Delete')}
      </button>
    </div>
  )
}