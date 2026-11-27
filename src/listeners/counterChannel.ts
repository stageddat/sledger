import { ApplyOptions } from '@sapphire/decorators';
import { Events, Listener } from '@sapphire/framework';
import { ChannelType, DiscordAPIError, RESTJSONErrorCodes, type Message, type TextChannel, type Webhook } from 'discord.js';
import { isCounterChannel, setCountLogMessage, tryCount } from '../lib/counter';

// Postgres `integer` tops out at 2_147_483_647, so cap the digits we accept
const numberPattern = /^\d{1,9}$/;

/**
 * Counting channels: valid numbers are deleted and reposted through a webhook with the author's name and avatar,
 * so nobody can delete or edit their count afterwards. Anything else is deleted.
 */
@ApplyOptions<Listener.Options>({ event: Events.MessageCreate })
export class CounterChannelListener extends Listener<typeof Events.MessageCreate> {
	// One queue per channel: messages are handled in order (otherwise "43" could be checked before "42" is saved),
	// and a busy channel doesn't slow down the others
	readonly #queues = new Map<string, Promise<void>>();
	readonly #webhooks = new Map<string, Webhook>();

	public override run(message: Message) {
		// Webhook messages include our own reposts
		if (!message.inGuild() || message.webhookId || message.author.id === this.container.client.user?.id) return;
		if (!isCounterChannel(message.channelId)) return;

		const previous = this.#queues.get(message.channelId) ?? Promise.resolve();
		const next = previous.then(() => this.handle(message)).catch((error) => this.container.logger.error('[counter]', error));
		this.#queues.set(message.channelId, next);
	}

	private async handle(message: Message<true>) {
		const content = message.content.trim();
		// String(Number(...)) rejects leading zeros like "007"
		if (!numberPattern.test(content) || String(Number(content)) !== content) return this.deleteQuietly(message);

		const logId = await tryCount(message.channelId, Number(content), message.author.id);
		if (logId === null) return this.deleteQuietly(message);

		await this.deleteQuietly(message);

		if (message.channel.type !== ChannelType.GuildText) return;
		const sent = await this.repost(message.channel, {
			content,
			username: sanitizeWebhookName(message.member?.displayName ?? message.author.displayName),
			avatarURL: message.member?.displayAvatarURL() ?? message.author.displayAvatarURL()
		});
		await setCountLogMessage(logId, sent.id);
	}

	private async repost(channel: TextChannel, options: { content: string; username: string; avatarURL: string }) {
		const payload = { ...options, allowedMentions: { parse: [] } };
		try {
			return await (await this.getWebhook(channel)).send(payload);
		} catch (error) {
			// Someone deleted our webhook: forget it and create a new one
			if (!(error instanceof DiscordAPIError) || error.code !== RESTJSONErrorCodes.UnknownWebhook) throw error;
			this.#webhooks.delete(channel.id);
			return (await this.getWebhook(channel)).send(payload);
		}
	}

	private async getWebhook(channel: TextChannel) {
		const cached = this.#webhooks.get(channel.id);
		if (cached) return cached;

		const botId = this.container.client.user!.id;
		const existing = (await channel.fetchWebhooks()).find((webhook) => webhook.owner?.id === botId && webhook.token);
		const webhook = existing ?? (await channel.createWebhook({ name: 'Sledger Counter', reason: 'Reposts for the counting channel' }));

		this.#webhooks.set(channel.id, webhook);
		return webhook;
	}

	private async deleteQuietly(message: Message) {
		try {
			await message.delete();
		} catch (error) {
			// Already gone (e.g. the author deleted it first)
			if (!(error instanceof DiscordAPIError) || error.code !== RESTJSONErrorCodes.UnknownMessage) throw error;
		}
	}
}

/** Discord rejects webhook names containing "discord" or "clyde", and caps them at 80 characters. */
function sanitizeWebhookName(name: string) {
	return name.replace(/discord|clyde/gi, '***').slice(0, 80) || 'Counter';
}
