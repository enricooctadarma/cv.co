import { useEffect, useState, type ChangeEvent } from 'react'
import { useFieldArray, useForm, useWatch, type Control, type Path, type UseFormRegister } from 'react-hook-form'
import { useT } from '../i18n'
import { emptyData, useCvStore } from '../store/useCvStore'
import type { CvData } from '../types/cv'

type FormValues = Omit<CvData, 'skills'> & { skills: string }
type ListName = 'experiences' | 'educations' | 'projects' | 'certificates'

const input = 'mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-900'
const label = 'block text-xs font-medium text-slate-500'
const ghost = 'rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-30'
const primary = 'rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-30'
const toList = (text: string) => text.split(',').map((s) => s.trim()).filter(Boolean)

const profile = [
  ['fullName', 'Nama lengkap', 'Full name'], ['headline', 'Profesi', 'Job title'],
  ['email', 'Email', 'Email'], ['phone', 'No. HP', 'Phone'],
  ['address', 'Kota', 'City'], ['province', 'Provinsi', 'Province'],
  ['postalCode', 'Kode pos', 'Postal code'], ['linkedin', 'LinkedIn', 'LinkedIn'],
  ['website', 'Website/GitHub', 'Website/GitHub'], ['languages', 'Bahasa yang dikuasai', 'Spoken languages'],
] as const

const lists: Record<ListName, [string, string, string][]> = {
  experiences: [['position', 'Posisi', 'Position'], ['company', 'Perusahaan', 'Company'], ['period', 'Periode', 'Period'], ['description', 'Tugas dan pencapaian, satu baris satu poin', 'Achievements, one per line']],
  educations: [['school', 'Sekolah/Kampus', 'School'], ['major', 'Jurusan', 'Major'], ['period', 'Periode', 'Period']],
  projects: [['name', 'Nama proyek', 'Project name'], ['link', 'Link', 'Link'], ['description', 'Deskripsi', 'Description']],
  certificates: [['name', 'Nama sertifikat', 'Certificate name'], ['issuer', 'Penerbit', 'Issuer'], ['year', 'Tahun', 'Year']],
}

function ListEditor({ name, control, register }: { name: ListName; control: Control<FormValues>; register: UseFormRegister<FormValues> }) {
  const t = useT()
  const { fields, append, remove, move } = useFieldArray({ control, name })
  const add = () => {
    const blank = Object.fromEntries(lists[name].map(([key]) => [key, '']))
    append({ ...blank, id: crypto.randomUUID() } as never)
  }

  return (
    <div className="space-y-6">
      {fields.map((field, i) => (
        <div key={field.id} className="space-y-3 border-b border-slate-100 pb-5">
          {lists[name].map(([key, id, en]) => {
            const path = `${name}.${i}.${key}` as Path<FormValues>
            return (
              <label key={key} className={label}>
                {t(id, en)}
                {key === 'description'
                  ? <textarea {...register(path)} rows={3} className={input} />
                  : <input {...register(path)} className={input} />}
              </label>
            )
          })}
          <div className="flex gap-1">
            <button type="button" className={ghost} disabled={i === 0} onClick={() => move(i, i - 1)}>{t('Naik', 'Up')}</button>
            <button type="button" className={ghost} disabled={i === fields.length - 1} onClick={() => move(i, i + 1)}>{t('Turun', 'Down')}</button>
            <button type="button" className={`${ghost} ml-auto text-red-600`} onClick={() => remove(i)}>{t('Hapus', 'Remove')}</button>
          </div>
        </div>
      ))}
      <button type="button" className="w-full rounded-lg bg-teal-50 py-2.5 text-sm font-medium text-teal-800" onClick={add}>
        {t('Tambah isian', 'Add entry')}
      </button>
    </div>
  )
}

export default function DataPage() {
  const t = useT()
  const { data, setData } = useCvStore()
  const { register, control, getValues, setValue, reset } = useForm<FormValues>({
    defaultValues: { ...data, skills: data.skills.join(', ') },
  })
  const values = useWatch({ control })
  const [step, setStep] = useState(0)

  useEffect(() => {
    const v = getValues()
    setData({ ...v, skills: toList(v.skills) })
  }, [values, getValues, setData])

  const tabs = [
    { title: t('Data diri', 'Profile'), done: values.fullName && values.email && values.phone },
    { title: t('Ringkasan', 'Summary'), done: values.summary },
    { title: t('Pengalaman', 'Experience'), done: values.experiences?.length, list: 'experiences' as const },
    { title: t('Pendidikan', 'Education'), done: values.educations?.length, list: 'educations' as const },
    { title: t('Proyek', 'Projects'), done: values.projects?.length, list: 'projects' as const },
    { title: t('Sertifikat', 'Certificates'), done: values.certificates?.length, list: 'certificates' as const },
    { title: t('Keahlian', 'Skills'), done: values.skills },
  ]
  const filled = tabs.filter((tab) => tab.done).length
  const list = tabs[step].list

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const img = await createImageBitmap(file)
    const size = Math.min(img.width, img.height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 300
    canvas.getContext('2d')!.drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 300, 300)
    setValue('photo', canvas.toDataURL('image/jpeg', 0.85))
  }

  return (
    <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-[170px_1fr] lg:h-[calc(100vh-7rem)]">
      <aside className="flex flex-wrap content-start gap-1 border-slate-200 bg-slate-50 p-3 sm:flex-col sm:flex-nowrap sm:border-r">
        {tabs.map((tab, i) => (
          <button key={i} type="button" onClick={() => setStep(i)}
            className={`rounded-lg px-3 py-2 text-left text-sm ${step === i ? 'bg-slate-900 font-medium text-white' : tab.done ? 'text-slate-900' : 'text-slate-400'}`}>
            {tab.title}
          </button>
        ))}
        <p className="w-full px-3 pt-4 text-xs text-slate-500">{filled}/{tabs.length} {t('bagian terisi', 'sections filled')}</p>
        <button type="button" className="px-3 text-left text-xs text-red-600"
          onClick={() => window.confirm(t('Hapus semua data?', 'Delete all data?')) && reset({ ...emptyData, skills: '' })}>
          {t('Kosongkan semua', 'Clear all')}
        </button>
      </aside>

      <div className="flex min-h-0 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <h2 className="text-xl font-bold">{tabs[step].title}</h2>
          {step === 0 && (
            <>
              <div className="flex flex-wrap items-center gap-4">
                {values.photo && <img src={values.photo} alt="" className="h-16 w-16 rounded-full object-cover" />}
                <label className="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-sm">
                  {t('Pilih foto', 'Choose photo')}
                  <input type="file" accept="image/*" onChange={onPhoto} className="hidden" />
                </label>
                {values.photo && <button type="button" className={ghost} onClick={() => setValue('photo', '')}>{t('Hapus', 'Remove')}</button>}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {profile.map(([name, id, en]) => (
                  <label key={name} className={label}>{t(id, en)}<input {...register(name)} className={input} /></label>
                ))}
              </div>
            </>
          )}
          {step === 1 && <textarea {...register('summary')} rows={8} placeholder={t('Pengalaman dan kekuatanmu dalam 2-4 kalimat', 'Your experience and strengths in 2-4 sentences')} className={input} />}
          {list && <ListEditor key={list} name={list} control={control} register={register} />}
          {step === 6 && <input {...register('skills')} placeholder={t('Pisahkan dengan koma', 'Separate with commas')} className={input} />}
        </div>
        <div className="flex justify-between border-t border-slate-100 px-6 py-3">
          <button type="button" className={ghost} disabled={step === 0} onClick={() => setStep(step - 1)}>{t('Kembali', 'Back')}</button>
          <button type="button" className={primary} disabled={step === tabs.length - 1} onClick={() => setStep(step + 1)}>{t('Lanjut', 'Next')}</button>
        </div>
      </div>
    </div>
  )
}