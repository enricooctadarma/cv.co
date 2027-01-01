const jobs = ['Web Developer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Mobile Developer', 'UI/UX Designer', 'Data Analyst', 'Graphic Designer', 'Staff Administrasi']

export const suggestions: Record<string, string[]> = {
  headline: jobs,
  'experiences.position': [...jobs, 'Web Developer Intern', 'Full Stack Developer Intern', 'Ketua', 'Wakil Ketua', 'Instruktur'],
  'educations.major': ['D3 Teknik Informatika', 'D4 Teknologi Rekayasa Perangkat Lunak', 'S1 Teknik Informatika', 'S1 Sistem Informasi', 'SMA IPA', 'SMA IPS', 'SMK Rekayasa Perangkat Lunak'],
  province: ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Sumatera Selatan', 'DKI Jakarta', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur', 'Banten', 'Bali'],
  'languages.name': ['Bahasa Indonesia', 'English', 'Mandarin', 'Japanese', 'Korean', 'Arabic'],
  'languages.level': ['Native', 'Fluent', 'Professional', 'Intermediate', 'Basic'],
}

export const skillOptions = {
  skills: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Laravel', 'PHP', 'Python', 'Node.js', 'Flutter', 'Tailwind CSS', 'MySQL', 'PostgreSQL', 'REST API'],
  softSkills: ['Komunikasi', 'Kerja sama tim', 'Kepemimpinan', 'Pemecahan masalah', 'Manajemen waktu', 'Adaptif', 'Teliti'],
  tools: ['VS Code', 'Git', 'GitHub', 'Figma', 'Canva', 'Postman', 'Android Studio', 'Vercel', 'Microsoft Word', 'Excel', 'PowerPoint'],
}