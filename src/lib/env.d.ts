import type { ArrayString } from '@skyra/env-utilities';

declare module '@skyra/env-utilities' {
	interface Env {
		DISCORD_TOKEN: string;
		/** Space-separated Discord user IDs allowed to run admin commands. */
		ADMIN_IDS: ArrayString;
		BOTS_CHANNEL_ID: string;
		DATABASE_URL: string;
	}
}
