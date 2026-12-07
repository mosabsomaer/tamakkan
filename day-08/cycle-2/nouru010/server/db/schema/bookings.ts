import { date, index, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { timestamps } from './_shared'
import { spaces } from './spaces'

export const bookings = pgTable(
  'bookings',
  {
    // uuid for the same reason as spaces.id: ids reveal nothing and are safe to expose in URLs
    id: uuid('id').primaryKey().defaultRandom(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => spaces.id, { onDelete: 'restrict' }),
    // A calendar day with no time or timezone: 'YYYY-MM-DD'
    date: date('date', { mode: 'string' }).notNull(),
    email: text('email').notNull(),
    // Nullable on purpose. A real subscriber can exist without it: the email
    // already identifies them, and a walk-in booked by reception may give no
    // name. NOT NULL would also force a made-up default onto every booking
    // saved before this column existed, which is invented data.
    name: text('name'),
    ...timestamps,
  },
  // The capacity check counts bookings per space per day: index that lookup
  (t) => [index('bookings_space_id_date_idx').on(t.spaceId, t.date)]
)
