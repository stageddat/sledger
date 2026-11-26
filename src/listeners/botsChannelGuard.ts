import { ApplyOptions } from '@sapphire/decorators';
import { Events, Listener } from '@sapphire/framework';
import type { Message } from 'discord.js';
import { config } from '../lib/config';

/** Keeps the #bots channel clean: only bot messages stay, anything a human posts is deleted. */
@ApplyOptions<Listener.Options>({ event: Events.MessageCreate })
export class BotsChannelGuardListener extends Listener<typeof Events.MessageCreate> {
	public override async run(message: Message) {
		if (message.channelId !== config.channels.bots || message.author.bot) return;

		await message.delete();
	}
}
