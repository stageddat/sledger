import { ApplyOptions } from '@sapphire/decorators';
import { InteractionHandler, InteractionHandlerTypes } from '@sapphire/framework';
import { ContainerBuilder, MessageFlags, type ButtonInteraction } from 'discord.js';
import { triviaButtonPrefix } from '../lib/factView';

interface TriviaAnswer {
	correctIndex: number;
	chosenIndex: number;
}

/** Trivia answer buttons: tells only the person who clicked whether they got it right. */
@ApplyOptions<InteractionHandler.Options>({ interactionHandlerType: InteractionHandlerTypes.Button })
export class TriviaAnswerHandler extends InteractionHandler {
	public override parse(interaction: ButtonInteraction) {
		const [prefix, correct, chosen] = interaction.customId.split(':');
		if (prefix !== triviaButtonPrefix) return this.none();
		return this.some<TriviaAnswer>({ correctIndex: Number(correct), chosenIndex: Number(chosen) });
	}

	public override async run(interaction: ButtonInteraction, { correctIndex, chosenIndex }: TriviaAnswer) {
		// Answer texts are read from the button labels, so they don't have to fit in the custom ID
		const { components } = interaction.message;
		const answer = findButtonLabel(components, `${triviaButtonPrefix}:${correctIndex}:${correctIndex}`) ?? 'unknown';
		const isCorrect = chosenIndex === correctIndex;

		const lines = isCorrect ? ['## ✅ Correct!', `The answer is **${answer}**.`] : ['## ❌ Not quite', `The answer is **${answer}**.`];
		if (!isCorrect) {
			const picked = findButtonLabel(components, `${triviaButtonPrefix}:${correctIndex}:${chosenIndex}`);
			if (picked) lines.push(`-# You picked ${picked}`);
		}

		const card = new ContainerBuilder()
			.setAccentColor(isCorrect ? correctColor : wrongColor)
			.addTextDisplayComponents((text) => text.setContent(lines.join('\n')));

		return interaction.reply({ components: [card], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });
	}
}

// Discord's own green and red
const correctColor = 0x57f287;
const wrongColor = 0xed4245;

/** Walks the message's nested components (container → action row → button) looking for a button by custom ID. */
function findButtonLabel(components: readonly unknown[], customId: string): string | null {
	for (const component of components as { customId?: string; label?: string; components?: unknown[] }[]) {
		if (component.customId === customId && component.label) return component.label;
		if (component.components) {
			const found = findButtonLabel(component.components, customId);
			if (found) return found;
		}
	}
	return null;
}
