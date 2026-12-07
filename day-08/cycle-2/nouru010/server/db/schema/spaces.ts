import { integer, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { timestamps } from './_shared'

export const spaces = pgTable('spaces', {
  // Using uuid instead of serial integer so IDs don't expose record counts and can be generated safely without sequence collisions
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  kind: text('kind').notNull(), // 'seat' | 'desk' | 'meeting room'
  capacity: integer('capacity').notNull(),
  ...timestamps,
})
