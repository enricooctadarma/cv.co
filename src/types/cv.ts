export type Experience = { id: string; position: string; company: string; period: string; description: string }
export type Education = { id: string; school: string; major: string; period: string }
export type Project = { id: string; name: string; link: string; description: string }
export type Certificate = { id: string; name: string; issuer: string; year: string }

export type CvData = {
  photo: string
  fullName: string
  headline: string
  email: string
  phone: string
  address: string
  province: string
  postalCode: string
  linkedin: string
  website: string
  summary: string
  experiences: Experience[]
  educations: Education[]
  projects: Project[]
  certificates: Certificate[]
  skills: string[]
  languages: string
}