import { ApplyOptions } from '@sapphire/decorators';
import { Command } from '@sapphire/framework';
import {
	ChannelType,
	ContainerBuilder,
	InteractionContextType,
	MessageFlags,
	PermissionFlagsBits,
	SeparatorSpacingSize,
	TimestampStyles,
	time,
	type Guild,
	type TextChannel
} from 'discord.js';
import { addCounterChannel, getCounterOverview, removeCounterChannel, setNextNumber, type CounterSummary } from '../lib/counter';
import { isBotAdmin } from '../lib/permissions';

// Permissions the bot needs in a counting channel to delete messages and repost them via webhook
const requiredChannelPermissions = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ManageWebhooks] as const;

// Discord caps a message at 40 components and 4000 characters of text: each server section uses 2 components
// and each channel ~200 characters, so 15 channels stays within both limits even if they're all in different servers
const maxListedChannels = 15;
const accentColor = 0x5865f2;
const formatNumber = (value: number) => value.toLocaleString('en-US');

@ApplyOptions<Command.Options>({
	description: 'Manage the counting channels'
})
export class CounterCommand extends Command {
	public override registerApplicationCommands(registry: Command.Registry) {
		registry.registerChatInputCommand((builder) =>
			builder
				.setName(this.name)
				.setDescription(this.description)
				.setContexts(InteractionContextType.Guild)
				// Hidden from members without Manage Messages; admins can change it in Server Settings → Integrations
				.setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
				.addSubcommand((subcommand) =>
					subcommand
						.setName('add-channel')
						.setDescription('Start counting in a channel')
						.addChannelOption((option) =>
							option
								.setName('channel')
								.setDescription('Text channel where people count')
								.setRequired(true)
								.addChannelTypes(ChannelType.GuildText)
						)
				)
				.addSubcommand((subcommand) =>
					subcommand
						.setName('remove-channel')
						.setDescription('Stop counting in a channel (its history is kept)')
						.addChannelOption((option) =>
							option
								.setName('channel')
								.setDescription('Counting channel to remove')
								.setRequired(true)
								.addChannelTypes(ChannelType.GuildText)
						)
				)
				.addSubcommand((subcommand) =>
					subcommand
						.setName('set-number')
						.setDescription('Set the next number to count (also lets anyone post it)')
						.addIntegerOption((option) =>
							option.setName('number').setDescription('The number that has to be posted next').setRequired(true).setMinValue(0)
						)
						.addChannelOption((option) =>
							option.setName('channel').setDescription('Counting channel (defaults to this one)').addChannelTypes(ChannelType.GuildText)
						)
				)
				.addSubcommand((subcommand) => subcommand.setName('info').setDescription('Overview of every counting channel (bot admins only)'))
		);
	}

	public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
		if (!interaction.inCachedGuild()) return;

		switch (interaction.options.getSubcommand(true)) {
			case 'add-channel':
				return this.addChannel(interaction);
			case 'remove-channel':
				return this.removeChannel(interaction);
			case 'set-number':
				return this.setNumber(interaction);
			case 'info':
				return this.info(interaction);
			default:
				return undefined;
		}
	}

	private async addChannel(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const channel = interaction.options.getChannel('channel', true, [ChannelType.GuildText]) as TextChannel;

		const missing = channel.permissionsFor(interaction.guild.members.me!).missing(requiredChannelPermissions);
		if (missing.length > 0) {
			return this.replyEphemeral(interaction, `I need these permissions in ${channel}: ${missing.join(', ')}`);
		}

		const added = await addCounterChannel(interaction.guildId, channel.id);
		return this.replyEphemeral(interaction, added ? `Counting started in ${channel}, from \`0\`` : `${channel} is already a counting channel`);
	}

	private async removeChannel(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const channel = interaction.options.getChannel('channel', true, [ChannelType.GuildText]);

		const removed = await removeCounterChannel(channel.id);
		return this.replyEphemeral(interaction, removed ? `Counting stopped in ${channel}` : `${channel} isn't a counting channel`);
	}

	private async setNumber(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		const number = interaction.options.getInteger('number', true);
		const channelId = interaction.options.getChannel('channel', false, [ChannelType.GuildText])?.id ?? interaction.channelId;

		const updated = await setNextNumber(channelId, number);
		return this.replyEphemeral(
			interaction,
			updated ? `Next number in <#${channelId}> set to \`${formatNumber(number)}\`` : `<#${channelId}> isn't a counting channel`
		);
	}

	private async info(interaction: Command.ChatInputCommandInteraction<'cached'>) {
		if (!isBotAdmin(interaction.user.id)) return this.replyEphemeral(interaction, 'Only bot admins can see the counting overview.');

		const overview = await getCounterOverview();
		const view = buildOverview(overview, (guildId) => this.container.client.guilds.cache.get(guildId));

		return interaction.reply({
			components: [view],
			flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
			allowedMentions: { parse: [] }
		});
	}

	private replyEphemeral(interaction: Command.ChatInputCommandInteraction<'cached'>, content: string) {
		return interaction.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
	}
}

function buildOverview(overview: Awaited<ReturnType<typeof getCounterOverview>>, getGuild: (guildId: string) => Guild | undefined) {
	const { channels, countsLast24h } = overview;
	const guildCount = new Set(channels.map((channel) => channel.guildId)).size;
	const totalCounts = channels.reduce((sum, channel) => sum + channel.totalCounts, 0);

	const view = new ContainerBuilder()
		.setAccentColor(accentColor)
		.addTextDisplayComponents((text) =>
			text.setContent(
				[
					'# 🔢 Counting overview',
					`-# ${guildCount} ${guildCount === 1 ? 'server' : 'servers'} · ${channels.length} ${channels.length === 1 ? 'channel' : 'channels'} · ` +
						`${formatNumber(totalCounts)} counts · ${formatNumber(countsLast24h)} in the last 24h`
				].join('\n')
			)
		);

	if (channels.length === 0) {
		return view
			.addSeparatorComponents((separator) => separator.setSpacing(SeparatorSpacingSize.Large))
			.addTextDisplayComponents((text) => text.setContent('No counting channels yet. Add one with `/counter add-channel`.'));
	}

	// Group the listed channels by server (rows already come ordered by guild)
	const sections = new Map<string, CounterSummary[]>();
	for (const channel of channels.slice(0, maxListedChannels)) {
		const section = sections.get(channel.guildId) ?? [];
		section.push(channel);
		sections.set(channel.guildId, section);
	}

	for (const [guildId, guildChannels] of sections) {
		const guildName = getGuild(guildId)?.name ?? `Unknown server (${guildId})`;
		view.addSeparatorComponents((separator) => separator.setSpacing(SeparatorSpacingSize.Large)).addTextDisplayComponents((text) =>
			text.setContent([`### ${guildName}`, ...guildChannels.map(describeChannel)].join('\n\n'))
		);
	}

	const hidden = channels.length - maxListedChannels;
	if (hidden > 0) view.addTextDisplayComponents((text) => text.setContent(`-# …and ${hidden} more`));

	return view
		.addSeparatorComponents((separator) => separator.setSpacing(SeparatorSpacingSize.Small))
		.addTextDisplayComponents((text) => text.setContent(`-# Updated ${time(new Date(), TimestampStyles.RelativeTime)}`));
}

function describeChannel(channel: CounterSummary) {
	const lastCount =
		channel.lastUserId && channel.lastCountAt
			? `<@${channel.lastUserId}> ${time(channel.lastCountAt, TimestampStyles.RelativeTime)}`
			: channel.lastCountAt
				? time(channel.lastCountAt, TimestampStyles.RelativeTime)
				: 'nobody yet';
	const top = channel.topCounter ? `<@${channel.topCounter.userId}> (${formatNumber(channel.topCounter.counts)})` : '—';

	return [
		`**<#${channel.channelId}>** — next: **${formatNumber(channel.nextNumber)}**`,
		`-# Last: ${lastCount} · ${formatNumber(channel.totalCounts)} counts · Top: ${top}`
	].join('\n');
}
