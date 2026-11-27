import { ApplyOptions } from '@sapphire/decorators';
import { Command } from '@sapphire/framework';
import { ChannelType, InteractionContextType, MessageFlags, PermissionFlagsBits, TimestampStyles, time, type TextChannel } from 'discord.js';
import {
	banFromVerification,
	buildVerificationPanel,
	checkRoleSetup,
	getVerificationConfig,
	listVerificationBans,
	logVerification,
	saveVerificationConfig,
	setVerified,
	unbanFromVerification
} from '../lib/verification';

// Discord caps a message at 2000 characters, so long ban lists are cut
const maxListedBans = 25;

@ApplyOptions<Command.Options>({
	description: 'Manage member verification',
	// Bot admins (ADMIN_IDS) only, in every server, whatever their Discord permissions
	preconditions: ['adminOnly']
})
export class VerificationCommand extends Command {
	public override registerApplicationCommands(registry: Command.Registry) {
		registry.registerChatInputCommand((builder) =>
			builder
				.setName(this.name)
				.setDescription(this.description)
				.setContexts(InteractionContextType.Guild)
				.addSubcommand((subcommand) =>
					subcommand
						.setName('setup')
						.setDescription('Choose the roles (and log channel) used by verification')
						.addRoleOption((option) =>
							option.setName('verified-role').setDescription('Given when someone accepts the rules').setRequired(true)
						)
						.addRoleOption((option) => option.setName('unverified-role').setDescription('Removed when someone verifies (optional)'))
						.addChannelOption((option) =>
							option
								.setName('log-channel')
								.setDescription('Where verifications are logged (optional)')
								.addChannelTypes(ChannelType.GuildText)
						)
				)
				.addSubcommand((subcommand) =>
					subcommand
						.setName('panel')
						.setDescription('Post the verification panel')
						.addChannelOption((option) =>
							option
								.setName('channel')
								.setDescription('Where to post it (defaults to this channel)')
								.addChannelTypes(ChannelType.GuildText)
						)
				)
				.addSubcommand((subcommand) =>
					subcommand
						.setName('ban')
						.setDescription("Stop someone from verifying (removes their verified role if they're verified)")
						.addUserOption((option) => option.setName('user').setDescription('Who to ban').setRequired(true))
						.addStringOption((option) => option.setName('reason').setDescription('Why (optional)').setMaxLength(200))
				)
				.addSubcommand((subcommand) =>
					subcommand
						.setName('unban')
						.setDescription('Let someone verify again')
						.addUserOption((option) => option.setName('user').setDescription('Who to unban').setRequired(true))
				)
				.addSubcommand((subcommand) => subcommand.setName('bans').setDescription('List who is banned from verifying'))
		);
	}

	public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
		if (!interaction.inCachedGuild()) return;

		switch (interaction.options.getSubcommand(true)) {
			case 'setup':
				return this.setup(interaction);
			case 'panel':
				return this.panel(interaction);
			case 'ban':
				return this.ban(interaction);
			case 'unban':
				return this.unban(interaction);
			case 'bans':
				return this.bans(interaction);
			default:
				return undefined;
		}
	}

	private async setup(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const config = {
			guildId: interaction.guildId,
			verifiedRoleId: interaction.options.getRole('verified-role', true).id,
			unverifiedRoleId: interaction.options.getRole('unverified-role')?.id ?? null,
			logChannelId: interaction.options.getChannel('log-channel', false, [ChannelType.GuildText])?.id ?? null
		};
		if (config.verifiedRoleId === config.unverifiedRoleId)
			return this.replyEphemeral(interaction, 'The verified and unverified roles must be different.');

		const problem = checkRoleSetup(interaction.guild, config);
		if (problem) return this.replyEphemeral(interaction, `Can't use these roles: ${problem}`);

		await saveVerificationConfig(config);
		const parts = [`verified role <@&${config.verifiedRoleId}>`];
		if (config.unverifiedRoleId) parts.push(`unverified role <@&${config.unverifiedRoleId}>`);
		parts.push(config.logChannelId ? `logging in <#${config.logChannelId}>` : 'no log channel');
		return this.replyEphemeral(interaction, `Verification set up: ${parts.join(', ')}. Post the panel with \`/verification panel\`.`);
	}

	private async panel(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const config = await getVerificationConfig(interaction.guildId);
		if (!config) return this.replyEphemeral(interaction, 'Set up verification first with `/verification setup`.');

		// Catch role problems now instead of when the first member tries to verify
		const problem = checkRoleSetup(interaction.guild, config);
		if (problem) return this.replyEphemeral(interaction, `The panel wouldn't work yet: ${problem}`);

		const channel = (interaction.options.getChannel('channel', false, [ChannelType.GuildText]) ?? interaction.channel) as TextChannel | null;
		if (!channel?.isSendable()) return this.replyEphemeral(interaction, "I can't post in that channel.");

		const missing = channel
			.permissionsFor(interaction.guild.members.me!)
			.missing([PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks]);
		if (missing.length > 0) return this.replyEphemeral(interaction, `I need these permissions in ${channel}: ${missing.join(', ')}`);

		await channel.send(buildVerificationPanel());
		return this.replyEphemeral(interaction, `Verification panel posted in ${channel}`);
	}

	private async ban(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const user = interaction.options.getUser('user', true);
		const reason = interaction.options.getString('reason');
		if (user.bot) return this.replyEphemeral(interaction, "You can't ban a bot");

		const banned = await banFromVerification(interaction.guildId, user.id, interaction.user.id, reason);
		if (!banned) return this.replyEphemeral(interaction, `${user} is already banned from verification.`);

		// Banning also takes the verification back from someone who already has it
		const config = await getVerificationConfig(interaction.guildId);
		const member = await interaction.guild.members.fetch(user.id).catch(() => null);
		let roleNote = '';
		if (config && member?.roles.cache.has(config.verifiedRoleId)) {
			const problem = await setVerified(member, config, false);
			roleNote = problem ? ` ⚠️ Couldn't remove their verified role: ${problem}` : ' Their verified role has been removed.';
		}

		if (config) {
			await logVerification(
				interaction.guild,
				config,
				`${user} has been banned from verification by ${interaction.user}${reason ? ` (${reason})` : ''}`
			);
		}
		return this.replyEphemeral(interaction, `${user} has been banned from verification.${roleNote}`);
	}

	private async unban(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const user = interaction.options.getUser('user', true);
		const unbanned = await unbanFromVerification(interaction.guildId, user.id);
		if (!unbanned) return this.replyEphemeral(interaction, `${user} is not banned from verification.`);

		const config = await getVerificationConfig(interaction.guildId);
		if (config) await logVerification(interaction.guild, config, `${user} has been unbanned from verification by ${interaction.user}`);
		return this.replyEphemeral(interaction, `${user} has been unbanned from verification. They can verify again.`);
	}

	private async bans(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const bans = await listVerificationBans(interaction.guildId);
		if (bans.length === 0) return this.replyEphemeral(interaction, 'Nobody is banned from verification.');

		const lines = bans
			.slice(0, maxListedBans)
			.map(
				(ban) =>
					`• <@${ban.userId}> — by <@${ban.bannedBy}> ${time(ban.createdAt, TimestampStyles.RelativeTime)}${ban.reason ? `: ${ban.reason}` : ''}`
			);
		if (bans.length > maxListedBans) lines.push(`…and ${bans.length - maxListedBans} more`);
		return this.replyEphemeral(interaction, [`**Banned from verification (${bans.length})**`, ...lines].join('\n'));
	}

	private replyEphemeral(interaction: Command.ChatInputCommandInteraction<'cached'>, content: string) {
		return interaction.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
	}
}
