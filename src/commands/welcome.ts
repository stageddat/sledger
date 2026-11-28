import { ApplyOptions } from '@sapphire/decorators';
import { Command } from '@sapphire/framework';
import { ChannelType, InteractionContextType, MessageFlags, PermissionFlagsBits, type TextChannel } from 'discord.js';
import { checkAssignableRoles } from '../lib/roles';
import { buildWelcomeCard, disableWelcome, saveWelcomeChannels, setJoinRoles } from '../lib/welcome';

// Discord allows at most 25 options per command; 5 join roles is plenty (the old bot gave 4)
const maxJoinRoles = 5;

// Permissions the bot needs in the welcome channel
const requiredChannelPermissions = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles] as const;

@ApplyOptions<Command.Options>({
	description: 'Manage the welcome card for new members',
	// Bot admins (ADMIN_IDS) only, in every server, whatever their Discord permissions
	preconditions: ['adminOnly']
})
export class WelcomeCommand extends Command {
	public override registerApplicationCommands(registry: Command.Registry) {
		registry.registerChatInputCommand((builder) =>
			builder
				.setName(this.name)
				.setDescription(this.description)
				.setContexts(InteractionContextType.Guild)
				.addSubcommand((subcommand) =>
					subcommand
						.setName('setup')
						.setDescription('Post a welcome card in a channel when someone joins')
						.addChannelOption((option) =>
							option
								.setName('channel')
								.setDescription('Where the welcome cards are posted')
								.setRequired(true)
								.addChannelTypes(ChannelType.GuildText)
						)
						.addChannelOption((option) =>
							option
								.setName('log-channel')
								.setDescription('Where problems are logged (optional)')
								.addChannelTypes(ChannelType.GuildText)
						)
				)
				.addSubcommand((subcommand) => {
					subcommand.setName('join-roles').setDescription('Roles given to everyone who joins (replaces the current ones)');
					for (let i = 1; i <= maxJoinRoles; i++) {
						subcommand.addRoleOption((option) =>
							option
								.setName(`role${i}`)
								.setDescription(i === 1 ? 'Role to give on join' : 'Another role (optional)')
								.setRequired(i === 1)
						);
					}
					return subcommand.addRoleOption((option) =>
						option.setName('staff-role').setDescription("Pinged in the log channel if the roles can't be given (optional)")
					);
				})
				.addSubcommand((subcommand) => subcommand.setName('clear-join-roles').setDescription('Stop giving roles on join'))
				.addSubcommand((subcommand) => subcommand.setName('preview').setDescription('Show a welcome card with your avatar (only you see it)'))
				.addSubcommand((subcommand) => subcommand.setName('disable').setDescription('Turn off the welcome (card and join roles)'))
		);
	}

	public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
		if (!interaction.inCachedGuild()) return;

		switch (interaction.options.getSubcommand(true)) {
			case 'setup':
				return this.setup(interaction);
			case 'join-roles':
				return this.joinRoles(interaction);
			case 'clear-join-roles':
				return this.clearJoinRoles(interaction);
			case 'preview':
				return this.preview(interaction);
			case 'disable':
				return this.disable(interaction);
			default:
				return undefined;
		}
	}

	private async setup(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const channel = interaction.options.getChannel('channel', true, [ChannelType.GuildText]) as TextChannel;
		const logChannel = interaction.options.getChannel('log-channel', false, [ChannelType.GuildText]);

		const missing = channel.permissionsFor(interaction.guild.members.me!).missing([...requiredChannelPermissions]);
		if (missing.length > 0) return this.replyEphemeral(interaction, `I need these permissions in ${channel}: ${missing.join(', ')}`);

		await saveWelcomeChannels(interaction.guildId, channel.id, logChannel?.id ?? null);
		const logNote = logChannel ? `, logging problems in ${logChannel}` : '';
		return this.replyEphemeral(interaction, `Welcome cards will be posted in ${channel}${logNote}. Try one with \`/welcome preview\`.`);
	}

	private async joinRoles(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const roleIds = new Set<string>();
		for (let i = 1; i <= maxJoinRoles; i++) {
			const role = interaction.options.getRole(`role${i}`);
			if (role) roleIds.add(role.id);
		}
		if (roleIds.has(interaction.guildId)) return this.replyEphemeral(interaction, 'Everyone already has @everyone.');

		const problem = checkAssignableRoles(interaction.guild, roleIds);
		if (problem) return this.replyEphemeral(interaction, `Can't give these roles: ${problem}`);

		const staffRole = interaction.options.getRole('staff-role');
		const saved = await setJoinRoles(interaction.guildId, [...roleIds], staffRole?.id ?? null);
		if (!saved) return this.replyEphemeral(interaction, 'Set up the welcome first with `/welcome setup`.');

		const roles = [...roleIds].map((id) => `<@&${id}>`).join(', ');
		const staffNote = staffRole ? ` If that fails, ${staffRole} gets pinged in the log channel.` : '';
		return this.replyEphemeral(interaction, `New members will get ${roles}.${staffNote}`);
	}

	private async clearJoinRoles(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const saved = await setJoinRoles(interaction.guildId, [], null);
		return this.replyEphemeral(interaction, saved ? 'New members no longer get roles on join.' : "The welcome isn't set up in this server.");
	}

	private async preview(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		await interaction.deferReply({ flags: MessageFlags.Ephemeral });
		const card = await buildWelcomeCard(interaction.member);
		return interaction.editReply({ content: 'A random template with your avatar:', files: [card] });
	}

	private async disable(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const disabled = await disableWelcome(interaction.guildId);
		return this.replyEphemeral(
			interaction,
			disabled ? 'Welcome turned off (no more cards or join roles).' : "The welcome isn't set up in this server."
		);
	}

	private replyEphemeral(interaction: Command.ChatInputCommandInteraction<'cached'>, content: string) {
		return interaction.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
	}
}
