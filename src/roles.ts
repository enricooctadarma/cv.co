// Yang disimpan adalah kuncinya, labelnya mengikuti bahasa yang dipilih
export const roles: Record<string, [string, string]> = {
  student: ['Mahasiswa', 'Student'],
  graduate: ['Fresh graduate', 'Fresh graduate'],
  employee: ['Karyawan', 'Employee'],
  freelancer: ['Freelancer', 'Freelancer'],
  seeker: ['Pencari kerja', 'Job seeker'],
}

// Data lama menyimpan labelnya, jadi dicocokkan balik ke kunci. Peran tulisan sendiri dibiarkan.
export const roleKey = (value = '') => Object.keys(roles).find((k) => k === value || roles[k].includes(value)) ?? value

export const roleLabel = (value: string | undefined, t: (id: string, en: string) => string) => {
  const pair = roles[roleKey(value)]
  return pair ? t(...pair) : (value ?? '')
}