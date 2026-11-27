import { container } from '@sapphire/framework';
import { and, count, desc, eq, gt, isNull, max, ne, or, sql } from 'drizzle-orm';
import type { Snowflake } from 'discord.js';
import { countLog, counter } from './db/schema';

// Counting channel IDs. Loaded once at startup so the message listener never waits on the database.
const counterChannels = new Set<Snowflake>();

export async function loadCounterChannels() {
	const rows = await container.db.select({ channelId: counter.channelId }).from(counter);
	counterChannels.clear();
	for (const { channelId } of rows) counterChannels.add(channelId);
}

export function isCounterChannel(channelId: Snowflake) {
	return counterChannels.has(channelId);
}

/** @returns false if the channel was already a counting channel */
export async function addCounterChannel(guildId: Snowflake, channelId: Snowflake) {
	const inserted = await container.db
		.insert(counter)
		.values({ guildId, channelId })
		.onConflictDoNothing()
		.returning({ channelId: counter.channelId });
	counterChannels.add(channelId);
	return inserted.length > 0;
}

/** Stops counting in the channel. Its count history in `count_log` is kept. */
export async function removeCounterChannel(channelId: Snowflake) {
	const deleted = await container.db.delete(counter).where(eq(counter.channelId, channelId)).returning({ channelId: counter.channelId });
	counterChannels.delete(channelId);
	return deleted.length > 0;
}

/**
 * Sets the next expected number and forgets the last counter, so anyone can continue.
 * @returns false if the channel isn't a counting channel
 */
export async function setNextNumber(channelId: Snowflake, nextNumber: number) {
	const updated = await container.db
		.update(counter)
		.set({ nextNumber, lastUserId: null })
		.where(eq(counter.channelId, channelId))
		.returning({ channelId: counter.channelId });
	return updated.length > 0;
}

/**
 * Accepts `number` from `userId` if it's the expected one and they weren't the last to count.
 * Check and update happen in a single UPDATE, so two simultaneous posts of the same number can't both win.
 * @returns the log entry ID, or null if the count was rejected
 */
export async function tryCount(channelId: Snowflake, number: number, userId: Snowflake) {
	return container.db.transaction(async (tx) => {
		const [accepted] = await tx
			.update(counter)
			.set({ nextNumber: sql`${counter.nextNumber} + 1`, lastUserId: userId })
			.where(
				and(eq(counter.channelId, channelId), eq(counter.nextNumber, number), or(isNull(counter.lastUserId), ne(counter.lastUserId, userId)))
			)
			.returning({ guildId: counter.guildId });

		if (!accepted) return null;

		const [entry] = await tx.insert(countLog).values({ guildId: accepted.guildId, channelId, number, userId }).returning({ id: countLog.id });
		return entry!.id;
	});
}

export async function setCountLogMessage(logId: number, messageId: Snowflake) {
	await container.db.update(countLog).set({ messageId }).where(eq(countLog.id, logId));
}

export interface CounterSummary {
	channelId: Snowflake;
	guildId: Snowflake;
	nextNumber: number;
	lastUserId: Snowflake | null;
	totalCounts: number;
	lastCountAt: Date | null;
	topCounter: { userId: Snowflake; counts: number } | null;
}

/** Everything `/counter info` shows: every counting channel with its stats, plus global activity. */
export async function getCounterOverview() {
	const dayAgo = sql`now() - interval '24 hours'`;

	const [channels, perChannel, perUser, [recent]] = await Promise.all([
		container.db.select().from(counter).orderBy(counter.guildId, counter.createdAt),
		container.db
			.select({ channelId: countLog.channelId, total: count(), lastAt: max(countLog.createdAt) })
			.from(countLog)
			.groupBy(countLog.channelId),
		container.db
			.select({ channelId: countLog.channelId, userId: countLog.userId, total: count() })
			.from(countLog)
			.groupBy(countLog.channelId, countLog.userId)
			.orderBy(desc(count())),
		container.db.select({ total: count() }).from(countLog).where(gt(countLog.createdAt, dayAgo))
	]);

	const statsByChannel = new Map(perChannel.map((row) => [row.channelId, row]));
	const topByChannel = new Map<Snowflake, { userId: Snowflake; counts: number }>();
	// Rows come sorted by count, so the first one seen per channel is its top counter
	for (const row of perUser) {
		if (!topByChannel.has(row.channelId)) topByChannel.set(row.channelId, { userId: row.userId, counts: row.total });
	}

	const summaries: CounterSummary[] = channels.map((channel) => {
		const stats = statsByChannel.get(channel.channelId);
		return {
			channelId: channel.channelId,
			guildId: channel.guildId,
			nextNumber: channel.nextNumber,
			lastUserId: channel.lastUserId,
			totalCounts: stats?.total ?? 0,
			lastCountAt: stats?.lastAt ? new Date(stats.lastAt) : null,
			topCounter: topByChannel.get(channel.channelId) ?? null
		};
	});

	return { channels: summaries, countsLast24h: recent?.total ?? 0 };
}
