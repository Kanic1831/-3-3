import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from '@/storage/database/shared/schema';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL missing');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // 必须加这个，否则连不上云数据库
  max: 10
});

export const db = drizzle(pool, { schema });