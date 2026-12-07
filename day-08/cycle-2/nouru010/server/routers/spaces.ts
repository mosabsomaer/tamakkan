import { asc } from 'drizzle-orm'
import { Hono } from 'hono'
import { db, spaces } from '@/server/db'

export const spacesRouter = new Hono().get('/', async (c) => {
  const rows = await db
    .select({
      id: spaces.id,
      name: spaces.name,
      kind: spaces.kind,
      capacity: spaces.capacity,
    })
    .from(spaces)
    .orderBy(asc(spaces.name))
  return c.json({ spaces: rows }, 200)
})
