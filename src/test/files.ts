import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** Read a project file (repo root relative) for static regression checks. */
export const readProjectFile = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8')
