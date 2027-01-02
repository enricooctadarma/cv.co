const jobs = ['Staff Administrasi', 'Customer Service', 'Sales Marketing', 'Akuntan', 'Perawat', 'Guru', 'Desainer Grafis', 'Digital Marketing', 'Operator Produksi', 'Kasir', 'Barista', 'Teknisi', 'HR Staff', 'Web Developer']

export const suggestions: Record<string, string[]> = {
  headline: jobs,
  'experiences.position': jobs,
  'organizations.position': ['Ketua', 'Wakil Ketua', 'Sekretaris', 'Bendahara', 'Koordinator Divisi', 'Anggota'],
  'activities.position': ['Relawan', 'Panitia', 'Koordinator Acara', 'Peserta', 'Pengajar'],
  'educations.major': ['S1 Manajemen', 'S1 Akuntansi', 'S1 Ilmu Komunikasi', 'S1 Hukum', 'S1 Psikologi', 'S1 Teknik Industri', 'S1 Pendidikan', 'S1 Informatika', 'D3 Keperawatan', 'D3 Administrasi Bisnis', 'SMA IPA', 'SMA IPS', 'SMK Akuntansi', 'SMK Perhotelan', 'SMK Teknik Mesin'],
  province: ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Sumatera Selatan', 'DKI Jakarta', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur', 'Banten', 'Bali'],
  'languages.name': ['Bahasa Indonesia', 'English', 'Mandarin', 'Japanese', 'Korean', 'Arabic'],
  'languages.level': ['Native', 'Fluent', 'Professional', 'Intermediate', 'Basic'],
}

export const skillOptions = {
  skills: ['Public speaking', 'Akuntansi', 'Pemasaran digital', 'Desain grafis', 'Pelayanan pelanggan', 'Analisis data', 'Penulisan konten', 'Fotografi', 'Administrasi', 'Negosiasi', 'Mengajar', 'Pengoperasian mesin', 'Pemrograman', 'Bahasa Inggris'],
  softSkills: ['Komunikasi', 'Kerja sama tim', 'Kepemimpinan', 'Pemecahan masalah', 'Manajemen waktu', 'Adaptif', 'Teliti', 'Disiplin', 'Kreatif', 'Inisiatif'],
  tools: ['Microsoft Word', 'Excel', 'PowerPoint', 'Google Workspace', 'Canva', 'Zoom', 'CapCut', 'Photoshop', 'Figma', 'Accurate', 'SPSS', 'AutoCAD'],
}