import { container } from '@sapphire/framework';
import { eq } from 'drizzle-orm';
import type { Snowflake } from 'discord.js';
import { botsChannel } from './db/schema';

// Bots channel IDs. Loaded once at startup so the message listener never waits on the database.
const botsChannels = new Set<Snowflake>();

export async function loadBotsChannels() {
	const rows = await container.db.select({ channelId: botsChannel.channelId }).from(botsChannel);
	botsChannels.clear();
	for (const { channelId } of rows) botsChannels.add(channelId);
}

export function isBotsChannel(channelId: Snowflake) {
	return botsChannels.has(channelId);
}

/** Sets the guild's bots channel, replacing the previous one. */
export async function setBotsChannel(guildId: Snowflake, channelId: Snowflake) {
	const [previous] = await container.db.select({ channelId: botsChannel.channelId }).from(botsChannel).where(eq(botsChannel.guildId, guildId));
	await container.db.insert(botsChannel).values({ guildId, channelId }).onConflictDoUpdate({ target: botsChannel.guildId, set: { channelId } });

	if (previous) botsChannels.delete(previous.channelId);
	botsChannels.add(channelId);
}

/** @returns false if the guild had no bots channel */
export async function removeBotsChannel(guildId: Snowflake) {
	const deleted = await container.db.delete(botsChannel).where(eq(botsChannel.guildId, guildId)).returning({ channelId: botsChannel.channelId });
	for (const { channelId } of deleted) botsChannels.delete(channelId);
	return deleted.length > 0;
}
