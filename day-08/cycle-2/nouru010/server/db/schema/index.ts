/**
 * Schema barrel: one file per table, re-exported here.
 *
 * To add a table:
 *   1. Write it in its own file: server/db/schema/spaces.ts
 *   2. Re-export it below:       export * from './spaces'
 *   3. Run npm run db:generate, read the SQL, then npm run db:migrate
 */

export * from './bookings'
export * from './spaces'
