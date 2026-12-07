// Adds the starting spaces. Safe to run more than once: a space whose name is
// already in the table is skipped. Run: npm run db:seed (after db:migrate)
import postgres from 'postgres'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('No DATABASE_URL. Copy .env.example to .env first.')
  process.exit(1)
}

const seedSpaces = [
  { name: 'Open seat', kind: 'seat', capacity: 20 },
  { name: 'Fixed desk', kind: 'desk', capacity: 5 },
  // A small capacity on purpose, so the 409 "space full" case is easy to try
  { name: 'Meeting room', kind: 'meeting room', capacity: 1 },
]

const sql = postgres(url, { connect_timeout: 5, onnotice: () => {} })
try {
  for (const space of seedSpaces) {
    const [existing] =
      await sql`select id from spaces where name = ${space.name}`
    if (existing) {
      console.log(`skip    ${space.name} (already there)`)
      continue
    }
    await sql`insert into spaces ${sql(space, 'name', 'kind', 'capacity')}`
    console.log(`added   ${space.name}`)
  }
  const rows =
    await sql`select id, name, kind, capacity from spaces order by name`
  console.table(rows)
} catch (error) {
  console.error(`Seed failed: ${error.message || error.code}`)
  if (error.code === '42P01') console.error('Run npm run db:migrate first.')
  process.exitCode = 1
} finally {
  await sql.end()
}
