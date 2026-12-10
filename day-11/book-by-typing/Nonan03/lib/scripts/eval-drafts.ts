/**
 * Day 11, cycle 2: score the booking drafts on the ten test sentences in
 * day-11/booking-requests-10.json, with today fixed to the file's date.
 *
 *   bun --env-file=.env lib/scripts/eval-drafts.ts
 *
 * Scoring (the file's own rule), over space, date, start, end and people:
 *   wrong  the sentence gave a value and the draft has another one (or none)
 *   guess  the sentence gave no value (right answer null) and the draft has one
 * The wording of `missing` is ignored. A run that fails counts all five fields
 * as wrong.
 */

import { draftFromText } from '@/server/ai/draft'
import seed from '../../day-11/booking-requests-10.json'

const FIELDS = ['space', 'date', 'start', 'end', 'people'] as const
type Field = (typeof FIELDS)[number]
type Value = string | number | null

// "10:00:00" and "10:00" are the same time.
const normal = (field: Field, value: Value | undefined): Value =>
  value === undefined || value === null
    ? null
    : field === 'start' || field === 'end'
      ? String(value).slice(0, 5)
      : value

const token = process.env.CLAUDE_CODE_OAUTH_TOKEN
const totals = { wrong: 0, guess: 0 }
const perField = Object.fromEntries(
  FIELDS.map((f) => [f, { wrong: 0, guess: 0 }])
) as Record<Field, { wrong: number; guess: number }>
const rows: Record<string, string | number>[] = []

for (const request of seed.requests) {
  const started = Date.now()
  let draft: Partial<Record<Field, Value>> | null = null
  let failure = ''
  try {
    draft = await draftFromText(request.text, token, seed.today)
  } catch (e) {
    failure = (e as Error).message
  }
  const row: Record<string, string | number> = { id: request.id }
  let wrong = 0
  let guess = 0
  for (const field of FIELDS) {
    const right = normal(field, request.right[field] as Value)
    const got = draft ? normal(field, draft[field]) : null
    let mark = 'ok'
    if (!draft) mark = 'WRONG (failed)'
    else if (right === null && got !== null) mark = `GUESS ${got}`
    else if (right !== got) mark = `WRONG ${got ?? 'null'} (want ${right})`
    if (mark.startsWith('WRONG')) {
      wrong++
      perField[field].wrong++
    } else if (mark.startsWith('GUESS')) {
      guess++
      perField[field].guess++
    }
    row[field] = mark
  }
  totals.wrong += wrong
  totals.guess += guess
  row.wrong = wrong
  row.guess = guess
  row.seconds = Math.round((Date.now() - started) / 100) / 10
  rows.push(row)
  console.log(
    `${request.id}: ${wrong} wrong, ${guess} guess${failure ? ` (failed: ${failure})` : ''}`
  )
}

console.table(rows)
console.table(perField)
console.log(
  `Errors: ${totals.wrong + totals.guess} (${totals.wrong} wrong, ${totals.guess} guesses) over ${seed.requests.length} sentences`
)
