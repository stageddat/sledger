import { ApplyOptions } from '@sapphire/decorators';
import { Command } from '@sapphire/framework';
import { ChannelType, InteractionContextType, MessageFlags, PermissionFlagsBits, type TextChannel } from 'discord.js';
import {
	configureDailyFact,
	dailyFactHour,
	dailyFactTimeZone,
	disableDailyFact,
	getDailyFact,
	postDailyFact,
	setDailyFactNumber
} from '../lib/dailyFact';

// Permissions the bot needs in the daily fact channel
const requiredChannelPermissions = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks] as const;

@ApplyOptions<Command.Options>({
	description: 'Manage the daily fact announcement',
	// Bot admins (ADMIN_IDS) only, in every server, whatever their Discord permissions
	preconditions: ['adminOnly']
})
export class DailyFactCommand extends Command {
	public override registerApplicationCommands(registry: Command.Registry) {
		registry.registerChatInputCommand((builder) =>
			builder
				.setName(this.name)
				.setDescription(this.description)
				.setContexts(InteractionContextType.Guild)
				.addSubcommand((subcommand) =>
					subcommand
						.setName('set-channel')
						.setDescription(`Post a fact every day at ${dailyFactHour}:00 (${dailyFactTimeZone}) in a channel`)
						.addChannelOption((option) =>
							option
								.setName('channel')
								.setDescription('Text channel for the daily fact')
								.setRequired(true)
								.addChannelTypes(ChannelType.GuildText)
						)
						.addRoleOption((option) => option.setName('role').setDescription('Role to ping with each fact (none if empty)'))
				)
				.addSubcommand((subcommand) =>
					subcommand
						.setName('set-number')
						.setDescription('Set the number of the next daily fact')
						.addIntegerOption((option) =>
							option.setName('number').setDescription('Number shown in the next post').setRequired(true).setMinValue(1)
						)
				)
				.addSubcommand((subcommand) => subcommand.setName('send-now').setDescription("Post a daily fact right now (counts as today's)"))
				.addSubcommand((subcommand) => subcommand.setName('disable').setDescription('Stop the daily fact'))
		);
	}

	public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
		if (!interaction.inCachedGuild()) return;

		switch (interaction.options.getSubcommand(true)) {
			case 'set-channel':
				return this.setChannel(interaction);
			case 'set-number':
				return this.setNumber(interaction);
			case 'send-now':
				return this.sendNow(interaction);
			case 'disable':
				return this.disable(interaction);
			default:
				return undefined;
		}
	}

	private async setChannel(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const channel = interaction.options.getChannel('channel', true, [ChannelType.GuildText]) as TextChannel;
		const role = interaction.options.getRole('role');

		const me = interaction.guild.members.me!;
		const missing = channel.permissionsFor(me).missing(requiredChannelPermissions);
		if (missing.length > 0) return this.replyEphemeral(interaction, `I need these permissions in ${channel}: ${missing.join(', ')}`);

		await configureDailyFact(interaction.guildId, channel.id, role?.id ?? null);

		// A role the bot can't mention would show up as plain text instead of pinging
		const canPing = !role || role.mentionable || channel.permissionsFor(me).has(PermissionFlagsBits.MentionEveryone);
		const roleNote = role ? `, pinging ${role}${canPing ? '' : " (⚠️ I can't ping it: make it mentionable or give me Mention Everyone)"}` : '';
		return this.replyEphemeral(
			interaction,
			`Daily fact will be posted in ${channel} every day at ${dailyFactHour}:00 (${dailyFactTimeZone})${roleNote}`
		);
	}

	private async setNumber(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const number = interaction.options.getInteger('number', true);

		const updated = await setDailyFactNumber(interaction.guildId, number);
		return this.replyEphemeral(
			interaction,
			updated ? `Next daily fact will be #${number}` : "The daily fact isn't set up here yet: use `/dailyfact set-channel` first"
		);
	}

	private async sendNow(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const config = await getDailyFact(interaction.guildId);
		if (!config) return this.replyEphemeral(interaction, "The daily fact isn't set up here yet: use `/dailyfact set-channel` first");

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });
		const number = await postDailyFact(config, true);
		return interaction.editReply(number === null ? "Couldn't post the fact, check the logs" : `Posted fact #${number} in <#${config.channelId}>`);
	}

	private async disable(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const disabled = await disableDailyFact(interaction.guildId);
		return this.replyEphemeral(interaction, disabled ? 'Daily fact disabled' : "The daily fact wasn't set up here");
	}

	private replyEphemeral(interaction: Command.ChatInputCommandInteraction<'cached'>, content: string) {
		return interaction.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
	}
}
