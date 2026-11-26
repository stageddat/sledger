import { AllFlowsPrecondition } from '@sapphire/framework';
import { envParseArray } from '@skyra/env-utilities';
import type { ChatInputCommandInteraction, ContextMenuCommandInteraction, Message, Snowflake } from 'discord.js';

export class AdminOnlyPrecondition extends AllFlowsPrecondition {
	public override chatInputRun(interaction: ChatInputCommandInteraction) {
		return this.checkAdmin(interaction.user.id);
	}

	public override contextMenuRun(interaction: ContextMenuCommandInteraction) {
		return this.checkAdmin(interaction.user.id);
	}

	public override messageRun(message: Message) {
		return this.checkAdmin(message.author.id);
	}

	private checkAdmin(userId: Snowflake) {
		return envParseArray('ADMIN_IDS', []).includes(userId) ? this.ok() : this.error({ message: 'You are not allowed to use this command.' });
	}
}

declare module '@sapphire/framework' {
	interface Preconditions {
		adminOnly: never;
	}
}
