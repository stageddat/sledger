import { envParseArray } from '@skyra/env-utilities';
import type { Snowflake } from 'discord.js';

/** Bot admins (ADMIN_IDS): same people in every server, unlike Discord permissions. */
export function isBotAdmin(userId: Snowflake) {
	return envParseArray('ADMIN_IDS', []).includes(userId);
}
