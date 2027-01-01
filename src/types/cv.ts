export type Experience = { id: string; category: string; position: string; company: string; start: string; end: string; description: string }
export type Education = { id: string; school: string; major: string; start: string; end: string }
export type Project = { id: string; name: string; link: string; description: string }
export type Certificate = { id: string; name: string; issuer: string; year: string; description: string }
export type Language = { id: string; name: string; level: string }

export type CvData = {
  photo: string; fullName: string; headline: string; email: string; phone: string
  address: string; province: string; postalCode: string; linkedin: string; website: string
  summary: string; bullet: string; tools: string
  experiences: Experience[]; educations: Education[]; projects: Project[]
  certificates: Certificate[]; languages: Language[]
  skills: string[]; softSkills: string[]
}