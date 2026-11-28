import { ApplyOptions } from '@sapphire/decorators';
import { Events, Listener } from '@sapphire/framework';
import type { GuildMember } from 'discord.js';
import { buildWelcomeCard, getWelcomeConfig, giveJoinRoles, logWelcome, type WelcomeConfig } from '../lib/welcome';

/** When someone joins: gives the join roles (e.g. Unverified) and posts a welcome card (random template + their avatar). */
@ApplyOptions<Listener.Options>({ event: Events.GuildMemberAdd })
export class WelcomeMemberListener extends Listener<typeof Events.GuildMemberAdd> {
	public override async run(member: GuildMember) {
		if (member.user.bot) return;

		const config = await getWelcomeConfig(member.guild.id);
		if (!config) return;

		// Independent steps: a failed card must not cost the member their roles, and the other way round
		await this.giveRoles(member, config);
		await this.postCard(member, config);
	}

	private async giveRoles(member: GuildMember, config: WelcomeConfig) {
		if (config.joinRoleIds.length === 0) return;

		const problem = await giveJoinRoles(member, config);
		if (problem) {
			await logWelcome(member.guild, config, `⚠️ Couldn't give the join roles to ${member}: ${problem}`, true);
		} else {
			const roles = config.joinRoleIds.map((id) => `<@&${id}>`).join(', ');
			await logWelcome(member.guild, config, `Gave ${roles} to ${member}`);
		}
	}

	private async postCard(member: GuildMember, config: WelcomeConfig) {
		try {
			const card = await buildWelcomeCard(member);

			const channel = member.guild.channels.cache.get(config.channelId);
			if (channel?.isSendable()) await channel.send({ files: [card] });
			else await logWelcome(member.guild, config, `⚠️ Couldn't post the welcome card for ${member}: the welcome channel is missing`);

			// Welcome DM: disabled for now. Uncomment (and import buildWelcomeDm) to send it again.
			// try {
			// 	await member.send(buildWelcomeDm(member, card));
			// } catch {
			// 	// DMs closed or the member left already
			// 	await logWelcome(member.guild, config, `Failed to send the welcome message to ${member}`);
			// }
		} catch (error) {
			this.container.logger.error('[welcome]', error);
			await logWelcome(
				member.guild,
				config,
				`⚠️ Couldn't post the welcome card for ${member}: ${error instanceof Error ? error.message : error}`
			);
		}
	}
}
