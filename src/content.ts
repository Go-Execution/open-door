export const organization = 'The Open Door Re-entry and Workforce Academy'
export const email = 'Hueyjones108@gmail.com'
export const phone = '+1 (314) 619-1511'
export const phoneLink = 'tel:+13146191511'

export const navigation = [
  ['Home', 'home'], ['About Us', 'about'], ['Programs', 'programs'],
  ['Leadership', 'leadership'], ['Get Involved', 'get-involved'], ['Contact', 'contact'],
] as const

export const programs = [
  {
    title: 'Transitional Housing',
    description: 'A supportive living environment for men returning from federal and state correctional facilities, helping them establish stability as they transition back into society.',
    photo: 'housing',
    alt: 'A welcoming living room with a sofa and sunlight across the floor',
  },
  {
    title: 'Vocational Training',
    description: 'Opportunities to develop practical, hands-on skills that support personal growth and preparation for employment.',
    photo: 'training',
    alt: 'Two men measuring timber together at a workshop bench',
  },
  {
    title: 'Workforce Development',
    description: 'Employment readiness support that helps participants prepare for the workplace, strengthen professional skills, and pursue career opportunities.',
    photo: 'workforce',
    alt: 'Two men reviewing a document beside a laptop',
  },
  {
    title: 'Life Skills & Re-entry Support',
    description: 'Practical guidance, resources, and everyday skills that help individuals navigate challenges and work toward independent living.',
    photo: 'life-skills',
    alt: 'A man writing in a notebook at a kitchen table',
  },
] as const

export const journey = [
  { title: 'Connect', description: 'Reach out to learn about available programs and support.', action: 'Get in touch', href: '#contact' },
  { title: 'Find Stability', description: 'Explore transitional housing and resources for a stable foundation.', action: 'Explore transitional housing', href: '#program-housing' },
  { title: 'Build Skills', description: 'Develop practical abilities and prepare for employment.', action: 'Explore vocational training', href: '#program-training' },
  { title: 'Move Forward', description: 'Work toward greater independence and a meaningful future.', action: 'Explore re-entry support', href: '#program-life-skills' },
] as const

export type Profile = {
  name: string
  photo?: string
  position?: string
  biography?: string
}

export const featuredLeader: Profile = { name: 'Rev. Huey Jones, Jr.' }
export const leadershipGroups: { title: string; profiles: Profile[] }[] = [
  { title: 'Board of Directors', profiles: [] },
  { title: 'Leadership Council Committee', profiles: [] },
]
