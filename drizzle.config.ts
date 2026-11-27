import { envParseString, setup } from '@skyra/env-utilities';
import { defineConfig } from 'drizzle-kit';

// Same env files as the bot (src/.env + .env.<NODE_ENV>[.local])
setup({ path: 'src/.env' });

export default defineConfig({
	dialect: 'postgresql',
	schema: './src/lib/db/schema.ts',
	out: './drizzle',
	dbCredentials: { url: envParseString('DATABASE_URL') }
});
