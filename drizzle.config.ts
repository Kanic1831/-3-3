import type { Config } from 'drizzle-kit';

export default {
  schema: './src/storage/database/shared/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL || process.env.PGDATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/kindergarten',
  },
} satisfies Config;