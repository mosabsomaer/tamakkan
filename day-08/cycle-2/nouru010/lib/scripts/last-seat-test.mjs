// The last-seat test: N requests at the same moment on a space with fewer seats.
// Exactly `capacity` must be saved (201) and the rest refused (409).
//
//   npm run dev                     (in another terminal)
//   npm run test:last-seat          (or: ... -- http://localhost:3001 10 3)
//
// It creates a temporary space, and deletes it and its bookings at the end.
import postgres from 'postgres'

const baseUrl = process.argv[2] ?? 'http://localhost:3000'
const requests = Number(process.argv[3] ?? 10)
const capacity = Number(process.argv[4] ?? 3)
const date = '2099-01-01'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('No DATABASE_URL. Copy .env.example to .env first.')
  process.exit(1)
}

const sql = postgres(url, { onnotice: () => {} })
const [space] = await sql`
  insert into spaces (name, kind, capacity)
  values (${`last-seat test ${Date.now()}`}, 'desk', ${capacity})
  returning id`

try {
  // Build every request first, then release them together
  const started = performance.now()
  const results = await Promise.all(
    Array.from({ length: requests }, (_, i) =>
      fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spaceId: space.id,
          date,
          email: `seat-${i + 1}@test.local`,
        }),
      }).then(async (res) => ({
        request: i + 1,
        status: res.status,
        body: (await res.json()).error ?? 'created',
      }))
    )
  )
  const ms = Math.round(performance.now() - started)

  console.table(results)
  const tally = Object.groupBy(results, (r) => r.status)
  const created = tally[201]?.length ?? 0
  const refused = tally[409]?.length ?? 0
  const [{ rows }] =
    await sql`select count(*)::int as rows from bookings where space_id = ${space.id}`

  console.log(`${requests} requests in ${ms} ms on a ${capacity}-seat space`)
  console.log(
    `201 created: ${created}   409 full: ${refused}   rows in DB: ${rows}`
  )

  const pass =
    created === capacity && refused === requests - capacity && rows === capacity
  console.log(pass ? 'PASS' : 'FAIL')
  if (!pass) process.exitCode = 1
} finally {
  await sql`delete from bookings where space_id = ${space.id}`
  await sql`delete from spaces where id = ${space.id}`
  await sql.end()
}
