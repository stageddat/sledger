import { ApplyOptions } from '@sapphire/decorators';
import { Command } from '@sapphire/framework';
import { factKinds, fetchFactWithFallback, type FactKind } from '../lib/facts';
import { buildFactMessage, factStyles } from '../lib/factView';

const randomChoice = 'random';

@ApplyOptions<Command.Options>({
	description: 'Get a random fact, or pick the kind'
})
export class FactCommand extends Command {
	public override registerApplicationCommands(registry: Command.Registry) {
		registry.registerChatInputCommand((builder) =>
			builder
				.setName(this.name)
				.setDescription(this.description)
				.addStringOption((option) =>
					option
						.setName('type')
						.setDescription('What kind of fact (random if empty)')
						.addChoices(
							{ name: '🎲 Random', value: randomChoice },
							...factKinds.map((kind) => ({ name: `${factStyles[kind].emoji} ${factStyles[kind].label}`, value: kind }))
						)
				)
		);
	}

	public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
		const type = interaction.options.getString('type') ?? randomChoice;
		const kind = type === randomChoice ? factKinds[Math.floor(Math.random() * factKinds.length)]! : (type as FactKind);

		// The APIs (plus fallbacks) can take longer than the 3 seconds Discord allows for a first reply
		await interaction.deferReply();

		const result = await fetchFactWithFallback(kind);
		if (!result) return interaction.editReply("Couldn't fetch a fact right now, please try again later.");

		// The layout follows the fact we actually got, so a cat fact never shows up as a "dog fact"
		return interaction.editReply({ ...buildFactMessage(result.kind, result.fact), allowedMentions: { parse: [] } });
	}
}
