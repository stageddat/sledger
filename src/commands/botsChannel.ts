import { ApplyOptions } from '@sapphire/decorators';
import { Command } from '@sapphire/framework';
import { ChannelType, InteractionContextType, MessageFlags, PermissionFlagsBits, type TextChannel } from 'discord.js';
import { removeBotsChannel, setBotsChannel } from '../lib/botsChannel';

// Permissions the bot needs to keep the channel clean
const requiredChannelPermissions = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ManageMessages] as const;

@ApplyOptions<Command.Options>({
	name: 'bots-channel',
	description: 'Manage the channel reserved for bots (human messages get deleted)',
	// Bot admins (ADMIN_IDS) only, in every server, whatever their Discord permissions
	preconditions: ['adminOnly']
})
export class BotsChannelCommand extends Command {
	public override registerApplicationCommands(registry: Command.Registry) {
		registry.registerChatInputCommand((builder) =>
			builder
				.setName(this.name)
				.setDescription(this.description)
				.setContexts(InteractionContextType.Guild)
				.addSubcommand((subcommand) =>
					subcommand
						.setName('set')
						.setDescription("Reserve a channel for bots (replaces this server's current one)")
						.addChannelOption((option) =>
							option.setName('channel').setDescription('Channel for bots').setRequired(true).addChannelTypes(ChannelType.GuildText)
						)
				)
				.addSubcommand((subcommand) => subcommand.setName('disable').setDescription('Stop deleting human messages in the bots channel'))
		);
	}

	public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
		if (!interaction.inCachedGuild()) return;

		switch (interaction.options.getSubcommand(true)) {
			case 'set':
				return this.set(interaction);
			case 'disable':
				return this.disable(interaction);
			default:
				return undefined;
		}
	}

	private async set(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const channel = interaction.options.getChannel('channel', true, [ChannelType.GuildText]) as TextChannel;

		const missing = channel.permissionsFor(interaction.guild.members.me!).missing([...requiredChannelPermissions]);
		if (missing.length > 0) return this.replyEphemeral(interaction, `I need these permissions in ${channel}: ${missing.join(', ')}`);

		await setBotsChannel(interaction.guildId, channel.id);
		return this.replyEphemeral(interaction, `${channel} is now the bots channel: messages from people there will be deleted.`);
	}

	private async disable(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const removed = await removeBotsChannel(interaction.guildId);
		return this.replyEphemeral(interaction, removed ? 'Bots channel disabled.' : "This server doesn't have a bots channel.");
	}

	private replyEphemeral(interaction: Command.ChatInputCommandInteraction<'cached'>, content: string) {
		return interaction.reply({ content, flags: MessageFlags.Ephemeral });
	}
}
