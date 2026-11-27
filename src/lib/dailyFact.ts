import { container } from '@sapphire/framework';
import { and, eq, isNull, lt, or, sql } from 'drizzle-orm';
import { ChannelType, type Snowflake } from 'discord.js';
import { dailyFact } from './db/schema';
import { factKinds, fetchFactWithFallback } from './facts';
import { buildFactMessage } from './factView';
import { botTimeZone, localNow } from './time';

export const dailyFactTimeZone = botTimeZone;
/** Local hour (in dailyFactTimeZone) from which the daily fact goes out. */
export const dailyFactHour = 17;

export { localNow };

export async function configureDailyFact(guildId: Snowflake, channelId: Snowflake, roleId: Snowflake | null) {
	// Configured after today's hour → start tomorrow instead of posting right away
	const { date, hour } = localNow();
	const lastSentOn = hour >= dailyFactHour ? date : null;

	await container.db
		.insert(dailyFact)
		.values({ guildId, channelId, roleId, lastSentOn })
		.onConflictDoUpdate({ target: dailyFact.guildId, set: { channelId, roleId } });
}

/** @returns false if the daily fact wasn't set up in this guild */
export async function disableDailyFact(guildId: Snowflake) {
	const deleted = await container.db.delete(dailyFact).where(eq(dailyFact.guildId, guildId)).returning({ guildId: dailyFact.guildId });
	return deleted.length > 0;
}

/** @returns false if the daily fact wasn't set up in this guild */
export async function setDailyFactNumber(guildId: Snowflake, nextNumber: number) {
	const updated = await container.db
		.update(dailyFact)
		.set({ nextNumber })
		.where(eq(dailyFact.guildId, guildId))
		.returning({ guildId: dailyFact.guildId });
	return updated.length > 0;
}

export async function getDailyFact(guildId: Snowflake) {
	const [row] = await container.db.select().from(dailyFact).where(eq(dailyFact.guildId, guildId));
	return row ?? null;
}

/** Guilds that haven't received today's fact yet. */
export async function getPendingDailyFacts(today: string) {
	return container.db
		.select()
		.from(dailyFact)
		.where(or(isNull(dailyFact.lastSentOn), lt(dailyFact.lastSentOn, today)));
}

/**
 * Marks today's fact as sent and takes its number, in one UPDATE. Claiming before posting means two runs
 * (or a restart mid-post) can never send the same day twice.
 * @param force claim even if today's fact already went out (for `/dailyfact send-now`)
 * @returns the number to show, or null if another run already claimed today
 */
export async function claimDailyFact(guildId: Snowflake, today: string, force = false) {
	const notSentToday = or(isNull(dailyFact.lastSentOn), lt(dailyFact.lastSentOn, today));
	const [claimed] = await container.db
		.update(dailyFact)
		.set({ lastSentOn: today, nextNumber: sql`${dailyFact.nextNumber} + 1` })
		.where(force ? eq(dailyFact.guildId, guildId) : and(eq(dailyFact.guildId, guildId), notSentToday))
		.returning({ number: sql<number>`${dailyFact.nextNumber} - 1` });
	return claimed?.number ?? null;
}

type DailyFactConfig = typeof dailyFact.$inferSelect;

/**
 * Posts today's fact for one guild: picks a random kind (falling back to the others if its API is down), claims the
 * day and pings the configured role.
 * @returns the posted fact number, or null if nothing was posted (already sent today, channel gone or every API down)
 */
export async function postDailyFact(config: DailyFactConfig, force = false) {
	const channel = container.client.channels.cache.get(config.channelId);
	if (channel?.type !== ChannelType.GuildText) {
		container.logger.warn(`[dailyFact] Channel ${config.channelId} of guild ${config.guildId} is missing or not a text channel`);
		return null;
	}

	// Fetch before claiming: if every API is down, the day stays unclaimed and the next check retries
	const preferred = factKinds[Math.floor(Math.random() * factKinds.length)]!;
	const result = await fetchFactWithFallback(preferred);
	if (!result) {
		container.logger.error(`[dailyFact] Every fact API failed for guild ${config.guildId}, will retry`);
		return null;
	}

	const today = localNow().date;
	const number = await claimDailyFact(config.guildId, today, force);
	if (number === null) return null;

	await channel.send({
		...buildFactMessage(result.kind, result.fact, { number, roleId: config.roleId }),
		allowedMentions: { roles: config.roleId ? [config.roleId] : [] },
		// If a send is retried after Discord already created the message (timeout, 5xx), Discord returns the
		// original instead of posting it again. This is what caused the old bot's duplicated daily facts.
		nonce: `df${today.replaceAll('-', '')}n${number}`,
		enforceNonce: true
	});
	return number;
}
