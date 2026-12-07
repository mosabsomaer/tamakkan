import { z } from 'zod'

export const createBookingSchema = z.object({
  spaceId: z.uuid({ error: 'Choose a space' }),
  date: z.iso.date({ error: 'Choose a date' }),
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
