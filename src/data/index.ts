import { z } from 'astro/zod'
import { parse } from 'yaml'
import educationFile from './education.yaml?raw'
import awardFile from './awards.yaml?raw'
import experienceFile from './experience.yaml?raw'
import newsFile from './news.yaml?raw'

const text = z.string().min(1)
const url = text.url()
const points = text.array().nonempty()
const month = text.regex(/^\d{4}-(0[1-9]|1[0-2])$/)
const work = z.object({ title: text, authors: points, summary: text })
const paper = work.extend({
  venue: text,
  paper: url,
  code: url,
  question: text,
  abstract: text,
  accepted: text.date(),
  announcement: text,
  image: text.optional(),
  alt: text.optional(),
})
const project = work.extend({ date: month, url, points })
const position = z.object({ title: text, date: text, id: text })
export const experience = z
  .object({
    interests: text,
    skills: z.record(text),
    research: position.extend({ topics: z.array(z.object({ title: text, points })) }),
    work: position.extend({ points }),
  })
  .parse(parse(experienceFile))
export const education = z
  .array(
    z.object({
      name: text,
      dates: text,
      degree: text,
      advisor: text.optional(),
      url: url.optional(),
    }),
  )
  .parse(parse(educationFile))
export const awards = z
  .array(
    z.object({
      title: text,
      pages: z.array(z.enum(['about', 'cv'])),
    }),
  )
  .parse(parse(awardFile))
const milestones = z.array(z.object({ date: month, text })).parse(parse(newsFile))

function entries<T>(files: Record<string, string>, schema: z.ZodType<T>) {
  return Object.entries(files).map(([path, source]) => {
    const id = path
      .split('/')
      .pop()!
      .replace(/\.yaml$/, '')
    if (!/^[\w-]+$/.test(id)) throw Error('Invalid slug: ' + path)
    return { ...schema.parse(parse(source)), id }
  })
}
const papers = import.meta.glob<string>('./papers/*.yaml', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const demos = import.meta.glob<string>('./projects/*.yaml', {
  query: '?raw',
  import: 'default',
  eager: true,
})
export const publications = entries(papers, paper)
  .sort((a, b) => b.accepted.localeCompare(a.accepted))
  .map((p) => ({ ...p, url: '/publication/' + p.id }))
export const projects = entries(demos, project).sort((a, b) => b.date.localeCompare(a.date))
export const news = [
  ...milestones,
  ...publications.map((item) => ({ date: item.accepted, item })),
].sort((a, b) => b.date.localeCompare(a.date))
export function dateLabel(date: string, short = false) {
  return new Date(date)
    .toLocaleDateString('en-US', {
      timeZone: 'UTC',
      month: short ? 'short' : 'long',
      year: 'numeric',
      day: date.length === 10 ? 'numeric' : undefined,
    })
    .replace(/^([A-Z][a-z]{2}) /, short ? '$1. ' : '$1 ')
}
