import { ButtonBuilder, ButtonStyle, ContainerBuilder, MessageFlags, SeparatorSpacingSize, escapeMarkdown, type Snowflake } from 'discord.js';
import type { Fact, FactKind } from './facts';
import { botTimeZone } from './time';

export const factStyles: Record<FactKind, { color: number; emoji: string; label: string }> = {
	general: { color: 0x6692d7, emoji: '🤔', label: 'Fun fact' },
	cat: { color: 0xffcc00, emoji: '🐱', label: 'Cat fact' },
	dog: { color: 0x964b00, emoji: '🐶', label: 'Dog fact' },
	onThisDay: { color: 0x3ba55d, emoji: '📅', label: 'On this day' },
	bornToday: { color: 0xeb459e, emoji: '🎂', label: 'Born on this day' },
	trivia: { color: 0x9b59b6, emoji: '🧠', label: 'Trivia' }
};

// Kinds tied to today's date show it next to the label ("ON THIS DAY · November 27")
const datedKinds = new Set<FactKind>(['onThisDay', 'bornToday']);
const dayFormat = new Intl.DateTimeFormat('en-US', { timeZone: botTimeZone, month: 'long', day: 'numeric' });

/** Trivia answer buttons: `trivia:<index of the right choice>:<index of this choice>`. */
export const triviaButtonPrefix = 'trivia';
const letters = ['A', 'B', 'C', 'D', 'E'];
// Discord button labels max out at 80 characters
const maxButtonLabel = 80;

export interface DailyHeader {
	number: number;
	roleId: Snowflake | null;
}

/**
 * Lays out a fact as a Components V2 message: colored card with the kind as title, a big heading, the text,
 * an optional picture (beside the text for portraits, below for landscapes), trivia answer buttons and a source footer.
 * @param daily adds the "Random Fact #N" header (and role ping) used by the daily post
 */
export function buildFactMessage(kind: FactKind, fact: Fact, daily?: DailyHeader) {
	const style = factStyles[kind];
	const card = new ContainerBuilder().setAccentColor(style.color);

	if (daily) {
		const ping = daily.roleId ? `<@&${daily.roleId}>\n` : '';
		card.addTextDisplayComponents((text) => text.setContent(`${ping}# 🎲 Random Fact #${daily.number}`)).addSeparatorComponents((separator) =>
			separator.setSpacing(SeparatorSpacingSize.Small)
		);
	}

	// Kind as a real title, with the date / trivia category underneath in small text
	const body = [`### ${style.emoji} ${style.label}`];
	const day = datedKinds.has(kind) ? dayFormat.format(new Date()) : null;
	const date = day && fact.year ? `${day}, ${fact.year}` : day;
	const subtitle = [date, fact.detail ? escapeMarkdown(fact.detail) : null].filter(Boolean);
	if (subtitle.length > 0) body.push(`-# ${subtitle.join(' · ')}`);
	// Trivia questions can be long, so they get a smaller heading than a name
	if (fact.heading) body.push(`${kind === 'trivia' ? '##' : '#'} ${escapeMarkdown(fact.heading)}`);
	if (fact.text) body.push(escapeMarkdown(fact.text));
	const content = body.join('\n');

	// Portraits next to the text (like a Wikipedia infobox) instead of a tall narrow picture with empty space beside it;
	// landscapes (maps, places) are wide enough to fill the card underneath
	if (fact.image && fact.image.height >= fact.image.width) {
		const { url } = fact.image;
		card.addSectionComponents((section) =>
			section.addTextDisplayComponents((text) => text.setContent(content)).setThumbnailAccessory((thumbnail) => thumbnail.setURL(url))
		);
	} else {
		card.addTextDisplayComponents((text) => text.setContent(content));
		if (fact.image) {
			const { url } = fact.image;
			// No description on purpose: it makes Discord show an "ALT" badge over the picture
			card.addMediaGalleryComponents((gallery) => gallery.addItems((item) => item.setURL(url)));
		}
	}

	if (fact.choices && fact.answer !== undefined) {
		const answerIndex = fact.choices.indexOf(fact.answer);
		const isTrueFalse = fact.choices.length === 2 && fact.choices[0] === 'True';
		const buttons = fact.choices.map((choice, index) =>
			new ButtonBuilder()
				.setCustomId(`${triviaButtonPrefix}:${answerIndex}:${index}`)
				.setStyle(ButtonStyle.Secondary)
				.setLabel((isTrueFalse ? choice : `${letters[index]}. ${choice}`).slice(0, maxButtonLabel))
		);
		card.addActionRowComponents((row) => row.setComponents(buttons));
	}

	card.addSeparatorComponents((separator) => separator.setSpacing(SeparatorSpacingSize.Small));
	const footer = `-# Source: [${fact.source.name}](<${fact.source.url}>)${fact.answer !== undefined ? ' · Pick an answer to check it' : ''}`;
	if (fact.link) {
		const link = fact.link;
		card.addSectionComponents((section) =>
			section
				.addTextDisplayComponents((text) => text.setContent(footer))
				.setButtonAccessory((button) => button.setStyle(ButtonStyle.Link).setLabel('Read on Wikipedia').setEmoji({ name: '📖' }).setURL(link))
		);
	} else {
		card.addTextDisplayComponents((text) => text.setContent(footer));
	}

	return { components: [card], flags: MessageFlags.IsComponentsV2 as const };
}
