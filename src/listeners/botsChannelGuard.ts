import { ApplyOptions } from '@sapphire/decorators';
import { Events, Listener } from '@sapphire/framework';
import { DiscordAPIError, RESTJSONErrorCodes, type Message } from 'discord.js';
import { isBotsChannel } from '../lib/botsChannel';

/** Keeps the bots channel clean: only bot messages stay, anything a human posts is deleted. */
@ApplyOptions<Listener.Options>({ event: Events.MessageCreate })
export class BotsChannelGuardListener extends Listener<typeof Events.MessageCreate> {
	public override async run(message: Message) {
		if (message.author.bot || !isBotsChannel(message.channelId)) return;

		try {
			await message.delete();
		} catch (error) {
			// Already deleted by someone else: nothing to do
			if (error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownMessage) return;
			this.container.logger.warn(`[bots-channel] Couldn't delete a message in ${message.channelId}: ${error}`);
		}
	}
}
