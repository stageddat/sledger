import { envParseString } from '@skyra/env-utilities';

// Read once at startup (imported from index.ts) so a missing variable fails fast instead of mid-command
export const config = {
	channels: {
		/** Channel reserved for bot commands and bot output; human messages get deleted. */
		bots: envParseString('BOTS_CHANNEL_ID')
	}
} as const;
