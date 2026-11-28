import { container } from '@sapphire/framework';
import { eq } from 'drizzle-orm';
import {
	ActionRowBuilder,
	AttachmentBuilder,
	ButtonBuilder,
	ButtonStyle,
	DiscordAPIError,
	RESTJSONErrorCodes,
	type Guild,
	type GuildMember,
	type Snowflake,
	type User
} from 'discord.js';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { rootDir } from './constants';
import { welcomeConfig } from './db/schema';
import { checkAssignableRoles } from './roles';

export type WelcomeConfig = typeof welcomeConfig.$inferSelect;

/**
 * Card templates designed in Canva (900x240, text included). One is picked at random for each new member;
 * to change them for a new season, replace or add PNGs in this folder.
 */
const templatesDir = join(rootDir, 'assets', 'welcome');

// Where the avatar goes on every template (same spot as the old bot's card)
const avatar = { left: 40, top: 18, size: 200 };

// ---------- Database ----------

export async function getWelcomeConfig(guildId: Snowflake) {
	const [row] = await container.db.select().from(welcomeConfig).where(eq(welcomeConfig.guildId, guildId));
	return row ?? null;
}

/** Sets the channels; keeps the join roles if the welcome was already set up. */
export async function saveWelcomeChannels(guildId: Snowflake, channelId: Snowflake, logChannelId: Snowflake | null) {
	await container.db
		.insert(welcomeConfig)
		.values({ guildId, channelId, logChannelId })
		.onConflictDoUpdate({ target: welcomeConfig.guildId, set: { channelId, logChannelId } });
}

/** @returns false if the welcome isn't set up in this guild yet */
export async function setJoinRoles(guildId: Snowflake, joinRoleIds: Snowflake[], staffRoleId: Snowflake | null) {
	const updated = await container.db
		.update(welcomeConfig)
		.set({ joinRoleIds, staffRoleId })
		.where(eq(welcomeConfig.guildId, guildId))
		.returning({ guildId: welcomeConfig.guildId });
	return updated.length > 0;
}

/** @returns false if the welcome wasn't set up in this guild */
export async function disableWelcome(guildId: Snowflake) {
	const deleted = await container.db.delete(welcomeConfig).where(eq(welcomeConfig.guildId, guildId)).returning({ guildId: welcomeConfig.guildId });
	return deleted.length > 0;
}

// ---------- Join roles ----------

/**
 * Gives the configured join roles in a single request (the old bot retried up to 10 times; discord.js already
 * retries rate limits and server errors, so a failure here means a real problem like a missing permission).
 * @returns a problem to log, or null on success (or when no join roles are configured)
 */
export async function giveJoinRoles(member: GuildMember, config: WelcomeConfig) {
	if (config.joinRoleIds.length === 0) return null;
	try {
		await member.roles.add(config.joinRoleIds, 'Join roles (welcome)');
		return null;
	} catch (error) {
		if (error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownMember) return 'they left before getting them';
		return checkAssignableRoles(member.guild, config.joinRoleIds) ?? (error instanceof Error ? error.message : String(error));
	}
}

// ---------- Card ----------

async function pickTemplate() {
	const files = (await readdir(templatesDir)).filter((file) => file.toLowerCase().endsWith('.png'));
	if (files.length === 0) throw new Error(`No welcome card templates (.png) in ${templatesDir}`);
	return join(templatesDir, files[Math.floor(Math.random() * files.length)]);
}

/** The member's avatar (or Discord's default one), cut into a circle. */
async function circleAvatar(user: User | GuildMember) {
	const response = await fetch(user.displayAvatarURL({ extension: 'png', size: 256 }), { signal: AbortSignal.timeout(10_000) });
	if (!response.ok) throw new Error(`Avatar download failed: HTTP ${response.status}`);

	const { size } = avatar;
	const circle = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></svg>`);
	return sharp(Buffer.from(await response.arrayBuffer()))
		.resize(size, size)
		.composite([{ input: circle, blend: 'dest-in' }])
		.png()
		.toBuffer();
}

/** A random template with the member's avatar pasted in its circle. */
export async function buildWelcomeCard(user: User | GuildMember) {
	const [template, avatarImage] = await Promise.all([pickTemplate(), circleAvatar(user)]);
	const card = await sharp(template)
		.composite([{ input: avatarImage, left: avatar.left, top: avatar.top }])
		.png()
		.toBuffer();
	return new AttachmentBuilder(card, { name: 'welcome.png' });
}

// ---------- Messages ----------

/** The old bot's welcome DM. Not sent for now (see listeners/welcomeMember.ts). */
export function buildWelcomeDm(member: GuildMember, card: AttachmentBuilder) {
	const button = new ButtonBuilder()
		.setCustomId('welcome-dm-origin')
		.setLabel('Sent from BestGamez Server')
		.setStyle(ButtonStyle.Secondary)
		.setDisabled(true);

	return {
		content: [
			`## Welcome ${member} to the **Official BestGamez Discord server**!`,
			'Thank you for joining and we hope you enjoy your stay.',
			'Before start chatting, please keep a few things in mind:',
			'',
			'- Respect the server rules: <#934367707212677150>',
			'- Verify before chatting: <#1147839409278963794>',
			'- Looking for server information? Find it here: <#1141740532553502720>!',
			'- Need help? Open ticket now: <#1136261793535246446>'
		].join('\n'),
		files: [card],
		components: [new ActionRowBuilder<ButtonBuilder>().addComponents(button)]
	};
}

/**
 * Sends a line to the configured log channel. Never throws: a broken log channel must not break the welcome.
 * @param pingStaff mention the staff role (when something needs a human)
 */
export async function logWelcome(guild: Guild, config: WelcomeConfig, content: string, pingStaff = false) {
	if (!config.logChannelId) return;
	const staffRoleId = pingStaff ? config.staffRoleId : null;
	try {
		const channel = guild.channels.cache.get(config.logChannelId);
		if (channel?.isSendable()) {
			await channel.send({
				content: staffRoleId ? `<@&${staffRoleId}>\n${content}` : content,
				allowedMentions: { parse: [], roles: staffRoleId ? [staffRoleId] : [] }
			});
		}
	} catch (error) {
		container.logger.warn(`[welcome] Couldn't log in ${config.logChannelId} of guild ${guild.id}: ${error}`);
	}
}
