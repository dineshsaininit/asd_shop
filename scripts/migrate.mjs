import { readFileSync } from 'node:fs'
import { db } from './_db.mjs'
await db.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
console.log('Database is up to date.')
await db.end()
