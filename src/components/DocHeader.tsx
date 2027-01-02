import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useT } from '../i18n'
import { docPath, modified, useDocs, type Doc } from '../store/useDocs'
import { confirmDelete, promptDialog, toast } from './Feedback'

const button = 'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:py-2 sm:text-sm'

export default function DocHeader({ doc }: { doc: Doc }) {
  const t = useT()
  const navigate = useNavigate()
  const { patch, remove } = useDocs()
  const { pathname } = useLocation()
  const path = docPath(doc)

  useEffect(() => {
    if (pathname !== path) navigate(path, { replace: true })
  }, [pathname, path, navigate])

  useEffect(() => {
    const previous = document.title
    document.title = `${doc.name} - CV.Enrico`
    return () => { document.title = previous }
  }, [doc.name])

  const rename = async () => {
    const name = await promptDialog(t('Ganti nama dokumen', 'Rename document'), doc.name)
    if (!name) return
    patch(doc.id, { name })
    toast(t('Nama diperbarui', 'Name updated'))
  }

  const destroy = async () => {
    const ok = await confirmDelete(t(`Hapus "${doc.name}"?`, `Delete "${doc.name}"?`), doc.name)
    if (!ok) return
    navigate('/dashboard')
    remove(doc.id)
    toast(t('Dokumen dihapus', 'Document deleted'))
  }

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <Link to="/dashboard" className={button}>← <span className="hidden sm:inline">{t('Beranda', 'Dashboard')}</span></Link>
      <div className="mr-auto min-w-0 flex-1">
        <h1 className="truncate text-sm font-bold sm:text-base">{doc.name}</h1>
        <p className="text-xs text-slate-400">{t('Diubah', 'Modified')} {modified(doc.updatedAt, t('id', 'en') as 'id' | 'en')}</p>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={rename} className={`${button} whitespace-nowrap`}>{t('Ganti nama', 'Rename')}</button>
        <button type="button" onClick={destroy} className={`${button} text-red-600`}>{t('Hapus', 'Delete')}</button>
      </div>
    </div>
  )
}