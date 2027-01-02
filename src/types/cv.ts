export type Experience = { id: string; category: string; position: string; company: string; start: string; end: string; description: string }
export type Education = { id: string; school: string; location: string; major: string; gpa: string; start: string; end: string }
export type Project = { id: string; name: string; link: string; description: string }
// `year` hanya untuk data lama, isian baru memakai start dan end
export type Certificate = { id: string; name: string; issuer: string; year: string; start: string; end: string; code: string; description: string }
export type Language = { id: string; name: string; level: string }

export type CvData = {
  photo: string; fullName: string; headline: string; email: string; phone: string
  address: string; province: string; postalCode: string; linkedin: string; website: string
  summary: string; bullet: string; tools: string
  experiences: Experience[]; organizations: Experience[]; activities: Experience[]
  educations: Education[]; projects: Project[]
  certificates: Certificate[]; languages: Language[]
  skills: string[]; softSkills: string[]
}

// Jenis pekerjaan: [Indonesia, Inggris]
export const jobTypes: Record<string, [string, string]> = {
  full: ['Penuh waktu', 'Full-time'], part: ['Paruh waktu', 'Part-time'], intern: ['Magang', 'Internship'],
  contract: ['Kontrak', 'Contract'], freelance: ['Lepas (freelance)', 'Freelance'],
}