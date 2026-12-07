import { z } from 'zod'

// The space is in Libya, so "today" is the calendar day there, not on the
// server (Vercel runs in UTC) and not in the visitor's browser.
const SPACE_TIME_ZONE = 'Africa/Tripoli'

// Today at the space as YYYY-MM-DD ('en-CA' formats dates that way)
export function todayAtSpace(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SPACE_TIME_ZONE,
  }).format(now)
}

export const createBookingSchema = z.object({
  spaceId: z.uuid({ error: 'Choose a space' }),
  date: z.iso
    .date({ error: 'Choose a date', abort: true })
    // YYYY-MM-DD strings sort like the dates they name
    .refine((date) => date >= todayAtSpace(), {
      error: 'Choose today or a later date',
    }),
  email: z.email({
    error: 'Enter a valid email address, like you@example.com',
  }),
  // Optional (see the name column in server/db/schema/bookings.ts).
  // Spaces are trimmed; an empty or blank name is saved as no name (null).
  name: z
    .string({ error: 'Enter your name as text' })
    .trim()
    .max(100, { error: 'Keep the name under 100 characters' })
    .optional()
    .transform((value) => value || null),
})

export type CreateBookingInput = z.infer<typeof createBookingSchema>
