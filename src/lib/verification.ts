import { container } from '@sapphire/framework';
import { and, desc, eq } from 'drizzle-orm';
import {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	DiscordAPIError,
	EmbedBuilder,
	PermissionFlagsBits,
	RESTJSONErrorCodes,
	type Guild,
	type GuildMember,
	type Snowflake
} from 'discord.js';
import { verificationBan, verificationConfig } from './db/schema';

export type VerificationConfig = typeof verificationConfig.$inferSelect;

// Button custom IDs. Same as the old Python bot, so panels it already posted keep working with this one.
export const verifyButtonId = 'verifybutton';
export const acceptRulesButtonId = 'rulesaccepted';
export const declineRulesButtonId = 'rulesdenied';

// ---------- Database ----------

export async function getVerificationConfig(guildId: Snowflake) {
	const [row] = await container.db.select().from(verificationConfig).where(eq(verificationConfig.guildId, guildId));
	return row ?? null;
}

export async function saveVerificationConfig(config: VerificationConfig) {
	const { guildId, ...settings } = config;
	await container.db.insert(verificationConfig).values(config).onConflictDoUpdate({ target: verificationConfig.guildId, set: settings });
}

export async function isVerificationBanned(guildId: Snowflake, userId: Snowflake) {
	const [row] = await container.db
		.select({ userId: verificationBan.userId })
		.from(verificationBan)
		.where(and(eq(verificationBan.guildId, guildId), eq(verificationBan.userId, userId)));
	return row !== undefined;
}

/** @returns false if the user was already banned */
export async function banFromVerification(guildId: Snowflake, userId: Snowflake, bannedBy: Snowflake, reason: string | null) {
	const inserted = await container.db
		.insert(verificationBan)
		.values({ guildId, userId, bannedBy, reason })
		.onConflictDoNothing()
		.returning({ userId: verificationBan.userId });
	return inserted.length > 0;
}

/** @returns false if the user wasn't banned */
export async function unbanFromVerification(guildId: Snowflake, userId: Snowflake) {
	const deleted = await container.db
		.delete(verificationBan)
		.where(and(eq(verificationBan.guildId, guildId), eq(verificationBan.userId, userId)))
		.returning({ userId: verificationBan.userId });
	return deleted.length > 0;
}

export async function listVerificationBans(guildId: Snowflake) {
	return container.db.select().from(verificationBan).where(eq(verificationBan.guildId, guildId)).orderBy(desc(verificationBan.createdAt));
}

// ---------- Roles ----------

/**
 * Checks the bot can hand out the configured roles: it needs Manage Roles and a highest role above them
 * (Discord doesn't let a bot manage roles at or above its own).
 * @returns a problem to show the admin, or null if everything is fine
 */
export function checkRoleSetup(guild: Guild, config: Pick<VerificationConfig, 'verifiedRoleId' | 'unverifiedRoleId'>) {
	const me = guild.members.me!;
	if (!me.permissions.has(PermissionFlagsBits.ManageRoles)) return 'I need the **Manage Roles** permission.';

	for (const roleId of [config.verifiedRoleId, config.unverifiedRoleId]) {
		if (!roleId) continue;
		const role = guild.roles.cache.get(roleId);
		if (!role) return `The role <@&${roleId}> doesn't exist anymore.`;
		if (role.managed) return `${role} is managed by an integration and can't be given by bots.`;
		if (role.comparePositionTo(me.roles.highest) >= 0) return `My highest role must be above ${role} in Server Settings → Roles.`;
	}
	return null;
}

/**
 * Swaps the member between unverified and verified in a single request, so they never end up with both or neither.
 * @param verified true to verify, false to take the verification back (ban)
 * @returns an error message if Discord refused, or null on success
 */
export async function setVerified(member: GuildMember, config: VerificationConfig, verified: boolean) {
	const roles = new Set(member.roles.cache.keys());
	roles.delete(member.guild.id); // @everyone can't be set explicitly

	const [add, remove] = verified ? [config.verifiedRoleId, config.unverifiedRoleId] : [config.unverifiedRoleId, config.verifiedRoleId];
	if (add) roles.add(add);
	if (remove) roles.delete(remove);

	try {
		await member.roles.set([...roles], verified ? 'Accepted the rules (verification)' : 'Banned from verification');
		return null;
	} catch (error) {
		if (error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.MissingPermissions) {
			return checkRoleSetup(member.guild, config) ?? 'Discord refused to change the roles (missing permissions).';
		}
		throw error;
	}
}

// ---------- Messages ----------

/** Sends a line to the configured log channel. Never throws: a broken log channel must not break verification. */
export async function logVerification(guild: Guild, config: VerificationConfig, content: string) {
	if (!config.logChannelId) return;
	try {
		const channel = guild.channels.cache.get(config.logChannelId);
		if (channel?.isSendable()) await channel.send({ content, allowedMentions: { parse: [] } });
	} catch (error) {
		container.logger.warn(`[verification] Couldn't log in ${config.logChannelId} of guild ${guild.id}: ${error}`);
	}
}

/** The verification panel, with the old bot's text and look. */
export function buildVerificationPanel() {
	const embed = new EmbedBuilder()
		.setTitle('Verify here!')
		.setDescription(
			[
				'Welcome to BestGamez Official Discord Server!',
				'',
				'If you want to have access to all the features and channels in this server, click the <a:Verify:1106081350970265621> button below',
				'',
				'**Verifying means that you accept the server rules and moderation system of this server. If you break any rules, you may be given a warn, timeout, or a ban from the server.**',
				'',
				'If you need help, check <#1132335791041949807> or open ticket in <#1136261793535246446>'
			].join('\n')
		)
		.setColor(0x2c2d31)
		.setThumbnail('https://i.ibb.co/k5vnMSs/bestgamez.webp');

	const button = new ButtonBuilder()
		.setCustomId(verifyButtonId)
		.setStyle(ButtonStyle.Secondary)
		.setEmoji({ id: '1106081350970265621', name: 'Verify', animated: true });

	return { embeds: [embed], components: [new ActionRowBuilder<ButtonBuilder>().addComponents(button)] };
}

/** The private "do you accept the rules?" question, with the old bot's Yes/No buttons. */
export function buildAcceptRulesPrompt() {
	const yes = new ButtonBuilder()
		.setCustomId(acceptRulesButtonId)
		.setStyle(ButtonStyle.Success)
		.setLabel('Yes')
		.setEmoji({ id: '1137065087362941099', name: 'accept', animated: true });
	const no = new ButtonBuilder()
		.setCustomId(declineRulesButtonId)
		.setStyle(ButtonStyle.Danger)
		.setLabel('No')
		.setEmoji({ id: '1137065121680724120', name: 'deny', animated: true });

	return {
		content: "Do you accept and will you comply with the server's rules?",
		components: [new ActionRowBuilder<ButtonBuilder>().addComponents(yes, no)]
	};
}
