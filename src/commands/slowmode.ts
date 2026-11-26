import { ApplyOptions } from '@sapphire/decorators';
import { Command } from '@sapphire/framework';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord.js';

// Discord's limit for rate_limit_per_user (6 hours)
const maxSlowmodeSeconds = 21_600;

@ApplyOptions<Command.Options>({
	description: 'Set the slowmode of this channel',
	preconditions: ['adminOnly'],
	requiredClientPermissions: [PermissionFlagsBits.ManageChannels]
})
export class SlowmodeCommand extends Command {
	public override registerApplicationCommands(registry: Command.Registry) {
		registry.registerChatInputCommand((builder) =>
			builder
				.setName(this.name)
				.setDescription(this.description)
				.setContexts(InteractionContextType.Guild)
				.addIntegerOption((option) =>
					option
						.setName('seconds')
						.setDescription('Delay between messages in seconds (0 disables slowmode)')
						.setRequired(true)
						.setMinValue(0)
						.setMaxValue(maxSlowmodeSeconds)
				)
		);
	}

	public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
		const seconds = interaction.options.getInteger('seconds', true);
		const { channel } = interaction;

		if (!channel || !('setRateLimitPerUser' in channel)) {
			return interaction.reply({ content: 'Slowmode cannot be set in this channel.', flags: MessageFlags.Ephemeral });
		}

		await channel.setRateLimitPerUser(seconds, `Set by ${interaction.user.username} via /slowmode`);
		return interaction.reply({ content: `Slowmode has been set to ${seconds} seconds`, flags: MessageFlags.Ephemeral });
	}
}
