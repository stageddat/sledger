import { container } from '@sapphire/framework';
import { envParseString } from '@skyra/env-utilities';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export type Database = NodePgDatabase<typeof schema>;

/** Opens the Postgres pool, checks it answers, and exposes it as `container.db`. */
export async function connectDatabase() {
	const pool = new Pool({ connectionString: envParseString('DATABASE_URL') });

	// Fail at startup if the database is unreachable instead of on the first query
	await pool.query('select 1');

	container.db = drizzle({ client: pool, schema });
	container.logger.info('Connected to database');
}

declare module '@sapphire/pieces' {
	interface Container {
		db: Database;
	}
}
