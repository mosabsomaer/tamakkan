// Server only: call this from a server action or route, never a client component.
// The token lives in .env (listed in .gitignore). Never prefix it with NEXT_PUBLIC_.
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { query } from '@anthropic-ai/claude-agent-sdk'
import { z } from 'zod'
import { BookingDraft } from './booking-draft-schema'

// It only drafts. The form shows the draft, the subscriber presses Book,
// and POST /api/bookings still checks capacity (409 when full).
// `today` is YYYY-MM-DD: the model has no clock, and the ten test sentences
// (Cycle 2) are scored against a fixed day.
export async function draftFromText(
  text: string,
  token: string | undefined,
  today: string
): Promise<BookingDraft> {
  // Guard first: an empty token would make replaceAll below insert "[token]" between every character.
  if (!token) {
    throw new Error(
      'No Claude token. Run claude setup-token and put it in .env.'
    )
  }
  const home = await mkdtemp(join(tmpdir(), 'draft-'))
  const ctl = new AbortController()
  // Settles (rejects) the moment the timeout fires, so nobody waits past it,
  // even when a result is already on its way.
  const timedOut = new Promise<never>((_, reject) => {
    ctl.signal.addEventListener('abort', () => reject(new Error('Timed out')), {
      once: true,
    })
  })
  let timer: ReturnType<typeof setTimeout> | undefined
  let read: Promise<BookingDraft> | undefined
  // env replaces the whole environment. Windows child processes also need SystemRoot,
  // and use USERPROFILE and TEMP instead of HOME.
  const win =
    process.platform === 'win32'
      ? {
          SystemRoot: process.env.SystemRoot,
          USERPROFILE: home,
          TEMP: home,
          TMP: home,
        }
      : {}
  try {
    const q = query({
      // The model has no clock: without today's date, "next Tuesday" has no answer.
      prompt: [
        `Today is ${today}.`,
        'Spaces: Room 1 (12 seats), Room 2 (6 seats), Open area (40 desks).',
        'Fill only what the sentence says. Leave everything else null and list it in missing.',
        'One desk with no number of people given means people is 1.',
        'A bare-hour range like "10 to 1" or "9 till 5" means the end is in the afternoon: 10:00 to 13:00, 09:00 to 17:00. Keep explicit 24-hour times like 14:00 exactly as written.',
        'If the end is still earlier than the start after that, set end to null and list it in missing. Never swap the times or guess a correction.',
        '',
        text,
      ].join('\n'),
      options: {
        outputFormat: {
          type: 'json_schema',
          schema: z.toJSONSchema(BookingDraft, { target: 'draft-7' }),
        },
        abortController: ctl,
        cwd: home,
        settingSources: [],
        env: {
          PATH: process.env.PATH,
          HOME: home,
          ...win,
          CLAUDE_CODE_OAUTH_TOKEN: token,
        },
      },
    })
    // At 60 seconds: abort, and close the query, which ends the Claude process.
    timer = setTimeout(() => {
      ctl.abort()
      q.close()
    }, 60_000)
    read = (async () => {
      for await (const msg of q) {
        if (ctl.signal.aborted) break // a result after the timeout is never used
        if (
          msg.type === 'result' &&
          msg.subtype === 'success' &&
          !msg.is_error &&
          msg.structured_output
        ) {
          return BookingDraft.parse(msg.structured_output) // never trust raw model output
        }
      }
      throw new Error('The model returned no valid booking draft.')
    })()
    return await Promise.race([read, timedOut])
  } catch (e) {
    if (ctl.signal.aborted) {
      throw new Error('The draft took longer than 60 seconds. Try again.')
    }
    throw new Error(String(e).replaceAll(token, '[token]')) // scrub the token from every error
  } finally {
    clearTimeout(timer)
    // Runs on its own, so a timeout answers at the limit, not after cleanup.
    void removeHome(home, read)
  }
}

/**
 * The temporary home is really thrown away: once the query has finished
 * (after a timeout, once the closed process has stopped), and with retries,
 * because Windows keeps a closed process's files locked for a moment (EBUSY).
 * A folder that still can't be deleted is logged, never thrown.
 */
async function removeHome(home: string, read?: Promise<unknown>) {
  await read?.catch(() => {})
  for (let attempt = 1; ; attempt++) {
    try {
      await rm(home, { recursive: true, force: true })
      return
    } catch (e) {
      if (attempt === 20) {
        console.error(`Could not delete ${home}:`, (e as Error).message)
        return
      }
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
  }
}
