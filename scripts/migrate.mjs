import pg from 'pg'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const { Client } = pg
const __dirname = dirname(fileURLToPath(import.meta.url))

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
if (!url) throw new Error('NEXT_PUBLIC_SUPABASE_URL not set')

// https://reuoncxifqtkmjjaqszb.supabase.co → db.reuoncxifqtkmjjaqszb.supabase.co
const ref = url.replace('https://', '').split('.')[0]
const host = `db.${ref}.supabase.co`

const client = new Client({
  host,
  port: 5432,
  database: 'postgres',
  user: 'postgres',
  password: process.env.SUPABASE_DB_PASSWORD,
  ssl: { rejectUnauthorized: false },
})

const sql = readFileSync(join(__dirname, '../supabase/migrations/001_init.sql'), 'utf8')

await client.connect()
console.log(`Connected to ${host}`)

try {
  await client.query(sql)
  console.log('✓ Migration 001_init.sql applied successfully')
} catch (err) {
  console.error('✗ Migration failed:', err.message)
  process.exit(1)
} finally {
  await client.end()
}
