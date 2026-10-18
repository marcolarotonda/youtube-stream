import { schema } from '@/db/schema.js';
import { NodePgDatabase, drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

export function createDb(connectionString: string): {
    db: Db;
    pool: Pool;
} {
    const pool = new Pool({ connectionString });
    return {
        db: drizzle(pool, { schema }),
        pool: pool,
    };
}

export type DbContainer = ReturnType<typeof createDb>;
export type Db = NodePgDatabase<typeof schema>;
