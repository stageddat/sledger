import { ApplyOptions } from '@sapphire/decorators';
import { Command } from '@sapphire/framework';
import { MessageFlags } from 'discord.js';

@ApplyOptions<Command.Options>({
	description: 'Shut down the bot',
	preconditions: ['adminOnly']
})
export class KillCommand extends Command {
	public override registerApplicationCommands(registry: Command.Registry) {
		registry.registerChatInputCommand((builder) => builder.setName(this.name).setDescription(this.description));
	}

	public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
		await interaction.reply({ content: 'WAIT, NOOOOOOOOOOOOOOOOOOOOOO', flags: MessageFlags.Ephemeral });

		this.container.logger.warn(`Shutdown requested by ${interaction.user.username} [${interaction.user.id}]`);
		await this.container.client.destroy();
		process.exit(0);
	}
}
