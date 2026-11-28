import './lib/setup';

import { LogLevel, SapphireClient } from '@sapphire/framework';
import { ActivityType, GatewayIntentBits } from 'discord.js';
import { loadBotsChannels } from './lib/botsChannel';
import { loadCounterChannels } from './lib/counter';
import { connectDatabase } from './lib/db';

const client = new SapphireClient({
	defaultPrefix: '!',
	caseInsensitiveCommands: true,
	logger: {
		level: LogLevel.Debug
	},
	intents: [
		GatewayIntentBits.DirectMessages,
		GatewayIntentBits.GuildMessages,
		GatewayIntentBits.Guilds,
		GatewayIntentBits.GuildMembers,
		GatewayIntentBits.MessageContent
	],
	loadMessageCommandListeners: true,
	presence: { activities: [{ name: 'Tower Defense Simulator', type: ActivityType.Playing }] }
});

const main = async () => {
	try {
		await connectDatabase();
		await Promise.all([loadCounterChannels(), loadBotsChannels()]);

		client.logger.info('Logging in...');
		await client.login();
		client.logger.info('Logged in!');
	} catch (error) {
		client.logger.fatal(error);
		await client.destroy();
		process.exit(1);
	}
};

// `docker stop` sends SIGTERM (Ctrl+C sends SIGINT): close the Discord connection cleanly instead of being killed
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
	process.once(signal, async () => {
		client.logger.info(`${signal} received, shutting down`);
		await client.destroy();
		process.exit(0);
	});
}

void main();
