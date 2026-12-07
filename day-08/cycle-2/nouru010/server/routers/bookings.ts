import { zValidator } from '@hono/zod-validator'
import { and, count, eq } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { bookings, db, spaces } from '@/server/db'
import { createBookingSchema } from '@/server/validation/bookings'

export const bookingsRouter = new Hono().post(
  '/',
  zValidator('json', createBookingSchema, (result, c) => {
    if (!result.success) {
      return c.json(
        {
          error: 'VALIDATION_ERROR',
          fields: z.flattenError(result.error).fieldErrors,
        },
        400
      )
    }
  }),
  async (c) => {
    const { spaceId, date, email, name } = c.req.valid('json')

    const outcome = await db.transaction(async (tx) => {
      // Lock the space row so two requests for the last seat run one after the other
      const [space] = await tx
        .select({ capacity: spaces.capacity })
        .from(spaces)
        .where(eq(spaces.id, spaceId))
        .for('update')
      if (!space) return { status: 'no-space' as const }

      const [{ taken }] = await tx
        .select({ taken: count() })
        .from(bookings)
        .where(and(eq(bookings.spaceId, spaceId), eq(bookings.date, date)))
      if (taken >= space.capacity) return { status: 'full' as const }

      const [booking] = await tx
        .insert(bookings)
        .values({ spaceId, date, email, name })
        .returning()
      return { status: 'created' as const, booking }
    })

    if (outcome.status === 'no-space') {
      return c.json(
        {
          error: 'VALIDATION_ERROR',
          fields: {
            spaceId: ['This space is no longer available. Choose another.'],
          },
        },
        400
      )
    }
    if (outcome.status === 'full') {
      return c.json(
        { error: 'SPACE_FULL', message: 'This space is full on that date' },
        409
      )
    }
    return c.json({ booking: outcome.booking }, 201)
  }
)
