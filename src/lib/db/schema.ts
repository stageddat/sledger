// Drizzle table definitions. After changing them, run `pnpm db:generate` to create a migration.
import { date, index, integer, pgTable, primaryKey, serial, text, timestamp } from 'drizzle-orm/pg-core';

/** Counting game state, one row per counting channel (any number of channels, in any guild). */
export const counter = pgTable(
	'counter',
	{
		channelId: text('channel_id').primaryKey(),
		guildId: text('guild_id').notNull(),
		/** The number that has to be posted next. */
		nextNumber: integer('next_number').notNull().default(0),
		/** Who posted the last valid number (can't count twice in a row); null = anyone. */
		lastUserId: text('last_user_id'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('counter_guild_id_idx').on(table.guildId)]
);

/** Every valid count, with the real author behind the webhook repost. */
export const countLog = pgTable(
	'count_log',
	{
		id: serial('id').primaryKey(),
		guildId: text('guild_id').notNull(),
		channelId: text('channel_id').notNull(),
		number: integer('number').notNull(),
		userId: text('user_id').notNull(),
		/** ID of the webhook message; null if the repost failed. */
		messageId: text('message_id').unique(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('count_log_channel_id_idx').on(table.channelId)]
);

/** Daily fact announcement, one per guild. */
export const dailyFact = pgTable('daily_fact', {
	guildId: text('guild_id').primaryKey(),
	channelId: text('channel_id').notNull(),
	/** Role pinged with each daily fact; null = no ping. */
	roleId: text('role_id'),
	/** Number shown in the next post ("Random Fact #N"). */
	nextNumber: integer('next_number').notNull().default(1),
	/** Local date (Europe/Madrid) of the last post, so a restart never posts twice in a day. */
	lastSentOn: date('last_sent_on')
});

/** Verification setup, one per guild. */
export const verificationConfig = pgTable('verification_config', {
	guildId: text('guild_id').primaryKey(),
	/** Given when someone accepts the rules. */
	verifiedRoleId: text('verified_role_id').notNull(),
	/** Removed when someone verifies (and given back if they get banned); null = not used. */
	unverifiedRoleId: text('unverified_role_id'),
	/** Where verifications are logged; null = no log. */
	logChannelId: text('log_channel_id')
});

/** People who can't verify in a guild. */
export const verificationBan = pgTable(
	'verification_ban',
	{
		guildId: text('guild_id').notNull(),
		userId: text('user_id').notNull(),
		reason: text('reason'),
		bannedBy: text('banned_by').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [primaryKey({ columns: [table.guildId, table.userId] })]
);

/** Welcome card for new members, one per guild. */
export const welcomeConfig = pgTable('welcome_config', {
	guildId: text('guild_id').primaryKey(),
	/** Where the welcome card is posted. */
	channelId: text('channel_id').notNull(),
	/** Where problems (e.g. a DM that couldn't be sent) are logged; null = no log. */
	logChannelId: text('log_channel_id'),
	/** Roles given to everyone who joins (e.g. Unverified). */
	joinRoleIds: text('join_role_ids').array().notNull().default([]),
	/** Pinged in the log channel when the join roles couldn't be given; null = no ping. */
	staffRoleId: text('staff_role_id')
});

/** Channel reserved for bot commands and bot output (human messages get deleted), one per guild. */
export const botsChannel = pgTable('bots_channel', {
	guildId: text('guild_id').primaryKey(),
	channelId: text('channel_id').notNull().unique()
});
