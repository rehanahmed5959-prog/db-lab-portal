import type { Exercise, Module } from '../types'
import { m01, examOnly as x1 } from './m01'
import { m02, examOnly as x2 } from './m02'
import { m03, examOnly as x3 } from './m03'
import { m04, examOnly as x4 } from './m04'
import { m05, examOnly as x5 } from './m05'
import { m06, examOnly as x6 } from './m06'
import { m07, examOnly as x7 } from './m07'
import { m08, examOnly as x8 } from './m08'
import { m09, examOnly as x9 } from './m09'
import { m10, examOnly as x10 } from './m10'

export const MODULES: Module[] = [m01, m02, m03, m04, m05, m06, m07, m08, m09, m10]

/** practice exercises shown in modules and the Practice Arena */
export const ALL_EXERCISES: Exercise[] = MODULES.flatMap((m) => m.exercises)

/** extra questions that only appear in the Exam Simulator (never in practice, so the exam is not memorised) */
export const EXAM_ONLY: Exercise[] = [...x1, ...x2, ...x3, ...x4, ...x5, ...x6, ...x7, ...x8, ...x9, ...x10]

export const moduleBySlug = (slug: string) => MODULES.find((m) => m.slug === slug)
