import { ApplyOptions } from '@sapphire/decorators';
import { Command } from '@sapphire/framework';
import { MessageFlags } from 'discord.js';

@ApplyOptions<Command.Options>({
	description: 'Show your Discord user ID'
})
export class MyIdCommand extends Command {
	public override registerApplicationCommands(registry: Command.Registry) {
		registry.registerChatInputCommand((builder) => builder.setName(this.name).setDescription(this.description));
	}

	public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
		return interaction.reply({ content: `Your Discord user ID is: \`${interaction.user.id}\``, flags: MessageFlags.Ephemeral });
	}
}
