import { type Db, createDb } from '@/db/db.js';
import {
    PostgreSqlContainer,
    StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import type { Pool } from 'pg';

import getSql from './sql/get.sql.js';

export async function createPgContainer() {
    const container = await new PostgreSqlContainer('postgres:17')
        .withDatabase('youtube_stream')
        .withUsername('postgres')
        .withPassword('password')
        .withExposedPorts(5432)
        .start();

    const created = createDb(container.getConnectionUri());
    const db = created.db;
    const pool = created.pool;
    return { container, db, pool };
}

export async function closePool(pool: Pool) {
    await pool.end();
}
export async function stopContainer(container: StartedPostgreSqlContainer) {
    await container.stop();
}

export async function initSchema(db: Db) {
    await db.execute(getSql.schema);
}

export async function truncateSchema(db: Db) {
    await db.execute(getSql.truncate);
}
