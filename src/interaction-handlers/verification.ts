import { ApplyOptions } from '@sapphire/decorators';
import { InteractionHandler, InteractionHandlerTypes } from '@sapphire/framework';
import { MessageFlags, type ButtonInteraction } from 'discord.js';
import {
	acceptRulesButtonId,
	buildAcceptRulesPrompt,
	declineRulesButtonId,
	getVerificationConfig,
	isVerificationBanned,
	logVerification,
	setVerified,
	verifyButtonId,
	type VerificationConfig
} from '../lib/verification';

type Step = 'verify' | 'accept' | 'decline';

const steps: Record<string, Step> = {
	[verifyButtonId]: 'verify',
	[acceptRulesButtonId]: 'accept',
	[declineRulesButtonId]: 'decline'
};

/**
 * Verification, in two steps: the panel's button asks (privately) whether they accept the rules, and Yes verifies.
 * Each click is handled on its own and nothing waits in memory, so it keeps working across bot restarts.
 */
@ApplyOptions<InteractionHandler.Options>({ interactionHandlerType: InteractionHandlerTypes.Button })
export class VerificationHandler extends InteractionHandler {
	public override parse(interaction: ButtonInteraction) {
		const step = steps[interaction.customId];
		return step ? this.some(step) : this.none();
	}

	public override async run(interaction: ButtonInteraction, step: Step) {
		if (!interaction.inCachedGuild()) return;

		const config = await getVerificationConfig(interaction.guildId);
		if (!config) return this.reply(interaction, step, "Verification isn't set up in this server yet.");

		const { member } = interaction;
		if (await isVerificationBanned(interaction.guildId, member.id)) {
			return this.reply(interaction, step, "Sorry, you are banned and can't verify :c");
		}

		if (member.roles.cache.has(config.verifiedRoleId)) {
			await logVerification(interaction.guild, config, `${member} tried to verify when it was already verified, no change has been made`);
			return this.reply(interaction, step, 'Sorry, you already verified!');
		}

		switch (step) {
			case 'verify':
				return interaction.reply({ ...buildAcceptRulesPrompt(), flags: MessageFlags.Ephemeral });
			case 'decline':
				await logVerification(
					interaction.guild,
					config,
					`${member} rejected the server rules and has not been given the verified role, no change has been made`
				);
				return interaction.update({ content: 'Sorry, you need to accept the rules to verify!', components: [] });
			case 'accept':
				return this.verify(interaction, config);
		}
	}

	private async verify(interaction: ButtonInteraction<'cached'>, config: VerificationConfig) {
		const { member, guild } = interaction;

		// Roles first, message after: the old bot said "Congratulations" before trying, even when it then failed
		const problem = await setVerified(member, config, true);
		if (problem) {
			await logVerification(guild, config, `⚠️ Couldn't verify ${member}: ${problem}`);
			return interaction.update({ content: "Sorry, I couldn't verify you right now. The staff has been notified.", components: [] });
		}

		const unverifiedNote = config.unverifiedRoleId ? ' and removed the unverified role' : '';
		await logVerification(guild, config, `${member} has accepted the rules and has been given the verified role${unverifiedNote}`);
		return interaction.update({ content: 'Congratulations, you have been verified!', components: [] });
	}

	/** The panel button opens a new private message; Yes/No edit the private one they were clicked on. */
	private reply(interaction: ButtonInteraction, step: Step, content: string) {
		return step === 'verify' ? interaction.reply({ content, flags: MessageFlags.Ephemeral }) : interaction.update({ content, components: [] });
	}
}
