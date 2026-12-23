import pg from 'pg'
if (!process.env.DATABASE_URL) { console.error('DATABASE_URL is not set'); process.exit(1) }
pg.types.setTypeParser(20, Number)
pg.types.setTypeParser(1700, Number)
export const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()
