import { container } from '@sapphire/framework';
import { localNow } from './time';

export type FactKind = 'general' | 'cat' | 'dog' | 'onThisDay' | 'bornToday' | 'trivia';

/** A fact as the APIs give it: plain text, no Discord formatting (factView.ts escapes and lays it out). */
export interface Fact {
	/** Big line above the text: the person or the trivia question. */
	heading?: string;
	/** Year of a dated fact, shown next to the day ("November 27, 1161"). */
	year?: string;
	text: string;
	/** Trivia: every option, already shuffled (true/false questions get ["True", "False"]). */
	choices?: string[];
	/** Trivia: the right option. */
	answer?: string;
	/** Small extra info next to the kind label, e.g. trivia category and difficulty. */
	detail?: string;
	/** Picture (Wikipedia), with its size so the layout can tell portraits from landscapes. */
	image?: { url: string; width: number; height: number };
	/** Where the fact comes from, linked in the footer. */
	source: { name: string; url: string };
	/** "Read more" button (the Wikipedia article). */
	link?: string;
}

interface FactSource {
	/** Built on every request, so sources like On this day always use today's date. */
	url: () => string;
	headers?: Record<string, string>;
	/** Pulls the fact out of the API's JSON response; undefined if the shape is unexpected. */
	extract: (json: any) => Fact | undefined;
}

const sourceLinks = {
	uselessFacts: { name: 'Useless Facts', url: 'https://uselessfacts.jsph.pl' },
	catFactNinja: { name: 'catfact.ninja', url: 'https://catfact.ninja' },
	meowFacts: { name: 'meowfacts', url: 'https://github.com/wh-iterabb-it/meowfacts' },
	dogApi: { name: 'Dog API', url: 'https://dogapi.dog' },
	// Wikipedia text is CC BY-SA, which asks for attribution
	wikipedia: { name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Wikipedia:Selected_anniversaries' },
	openTriviaDb: { name: 'Open Trivia DB', url: 'https://opentdb.com' }
} as const;

// Wikimedia asks API clients to identify themselves instead of sending a generic User-Agent
const wikipediaHeaders = { 'User-Agent': 'SledgerDiscordBot/1.0 (Discord bot)' };

function wikipediaOnThisDayUrl(type: 'selected' | 'births') {
	const [, month, day] = localNow().date.split('-');
	return `https://en.wikipedia.org/api/rest_v1/feed/onthisday/${type}/${month}/${day}`;
}

const pickRandom = <T>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];
const formatYear = (year: number) => (year < 0 ? `${-year} BC` : String(year));
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

interface WikipediaImage {
	source?: string;
	width?: number;
	height?: number;
}

/** One entry of Wikipedia's On this day feed (events and births share the shape). */
interface WikipediaEntry {
	text?: unknown;
	year?: unknown;
	pages?: { thumbnail?: WikipediaImage; originalimage?: WikipediaImage; content_urls?: { desktop?: { page?: string } } }[];
}

// The API's thumbnails are 330px (tiny when shown large) and originals can be ~10000px, so ask Wikimedia for this
// width. 960 is one of its standard thumbnail sizes, which are always available.
const wikipediaImageWidth = 960;

function entryImage(entry: WikipediaEntry): Fact['image'] {
	const page = entry.pages?.find((candidate) => candidate.thumbnail?.source);
	const thumbnail = page?.thumbnail;
	if (!thumbnail?.source || !thumbnail.width || !thumbnail.height) return undefined;

	const original = page?.originalimage;
	// Small originals are used as they are; Wikimedia can't upscale a thumbnail past the original size
	if (original?.source && original.width && original.height && original.width <= wikipediaImageWidth) {
		return { url: original.source, width: original.width, height: original.height };
	}
	return {
		url: thumbnail.source.replace(/\/\d+px-/, `/${wikipediaImageWidth}px-`),
		width: wikipediaImageWidth,
		height: Math.round((thumbnail.height * wikipediaImageWidth) / thumbnail.width)
	};
}

/** The entry's main article: the one with the picture if any, otherwise the first one. */
function entryLink(entry: WikipediaEntry) {
	const page = entry.pages?.find((candidate) => candidate.thumbnail?.source) ?? entry.pages?.[0];
	return page?.content_urls?.desktop?.page;
}

const sources: Record<FactKind, FactSource> = {
	general: {
		url: () => 'https://uselessfacts.jsph.pl/api/v2/facts/random?language=en',
		extract: (json) => (typeof json?.text === 'string' ? { text: json.text, source: sourceLinks.uselessFacts } : undefined)
	},
	cat: {
		// Two cat APIs, picked by size (catfact.ninja has ~330 facts, meowfacts ~90) so neither repeats much more than the other
		url: () => (Math.random() < 0.8 ? 'https://catfact.ninja/fact' : 'https://meowfacts.herokuapp.com/'),
		extract: (json) => {
			if (typeof json?.fact === 'string') return { text: json.fact, source: sourceLinks.catFactNinja };
			if (typeof json?.data?.[0] === 'string') return { text: json.data[0], source: sourceLinks.meowFacts };
			return undefined;
		}
	},
	// The old dog-api.kinduff.com domain only works through a redirect to dogapi.dog
	dog: {
		url: () => 'https://dogapi.dog/api/v2/facts?limit=1',
		extract: (json) => {
			const text: unknown = json?.data?.[0]?.attributes?.body;
			return typeof text === 'string' ? { text, source: sourceLinks.dogApi } : undefined;
		}
	},
	onThisDay: {
		// "selected" is Wikipedia's curated list for the date; "events" has more entries but less interesting ones
		url: () => wikipediaOnThisDayUrl('selected'),
		headers: wikipediaHeaders,
		extract: (json) => {
			const entries: WikipediaEntry[] = Array.isArray(json?.selected) ? json.selected : [];
			const entry = pickRandom(entries);
			if (typeof entry?.text !== 'string' || typeof entry.year !== 'number') return undefined;
			return {
				year: formatYear(entry.year),
				text: entry.text,
				image: entryImage(entry),
				link: entryLink(entry),
				source: sourceLinks.wikipedia
			};
		}
	},
	bornToday: {
		url: () => wikipediaOnThisDayUrl('births'),
		headers: wikipediaHeaders,
		extract: (json) => {
			const entries: WikipediaEntry[] = Array.isArray(json?.births) ? json.births : [];
			// Births with a picture tend to be better known people, so prefer those
			const withImage = entries.filter(entryImage);
			const entry = pickRandom(withImage.length > 0 ? withImage : entries);
			if (typeof entry?.text !== 'string' || typeof entry.year !== 'number') return undefined;

			// Entries look like "Bruce Lee, American-born Hong Kong actor and martial artist (d. 1973)"
			const [name = entry.text, ...rest] = entry.text.split(', ');
			const description = rest.join(', ');
			return {
				heading: name,
				text: description ? `${capitalize(description)} · born in ${formatYear(entry.year)}` : `Born in ${formatYear(entry.year)}`,
				image: entryImage(entry),
				link: entryLink(entry),
				source: sourceLinks.wikipedia
			};
		}
	},
	trivia: {
		// url3986 encoding is plain percent-encoding; the default would need an HTML entity decoder
		url: () => 'https://opentdb.com/api.php?amount=1&encode=url3986',
		extract: (json) => {
			const question = json?.response_code === 0 ? json.results?.[0] : undefined;
			if (typeof question?.question !== 'string' || typeof question.correct_answer !== 'string') return undefined;

			const answer = decodeURIComponent(question.correct_answer);
			const wrong: string[] = Array.isArray(question.incorrect_answers) ? question.incorrect_answers.map(decodeURIComponent) : [];
			const difficulty = capitalize(decodeURIComponent(question.difficulty));
			return {
				heading: decodeURIComponent(question.question),
				text: '',
				// Shuffled so the right answer isn't always in the same spot; true/false keeps its natural order
				choices: question.type === 'multiple' ? [answer, ...wrong].sort(() => Math.random() - 0.5) : ['True', 'False'],
				answer,
				detail: `${decodeURIComponent(question.category)} · ${difficulty}`,
				source: sourceLinks.openTriviaDb
			};
		}
	}
};

export const factKinds = Object.keys(sources) as FactKind[];

// Each API gets this long before we move on to the next one
const requestTimeoutMs = 5_000;
// Attempts per API when it answers with a broken fact, before falling back to another API
const attemptsPerSource = 3;
const minFactLength = 25;

/** Some APIs (especially catfact.ninja) contain truncated entries like "Female felines are \\superfecund". */
function isUsableFact(fact: Fact) {
	const content = `${fact.heading ?? ''} ${fact.text}`.trim();
	// Trivia questions can be short ("Who painted the Mona Lisa?") and still fine
	return (fact.answer !== undefined || content.length >= minFactLength) && !content.includes('\\');
}

/** @returns the fact, or null if the API failed, answered something unexpected or only gave broken facts */
export async function fetchFact(kind: FactKind): Promise<Fact | null> {
	const source = sources[kind];
	try {
		for (let attempt = 1; attempt <= attemptsPerSource; attempt++) {
			const url = source.url();
			const response = await fetch(url, {
				signal: AbortSignal.timeout(requestTimeoutMs),
				headers: { Accept: 'application/json', ...source.headers }
			});
			if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);

			const fact = source.extract(await response.json());
			if (!fact) throw new Error(`Unexpected response shape from ${url}`);

			fact.text = fact.text.trim();
			if (isUsableFact(fact)) return fact;
			container.logger.warn(`[facts] Skipped a broken ${kind} fact: ${JSON.stringify(fact.text)}`);
		}
		throw new Error(`${attemptsPerSource} broken facts in a row`);
	} catch (error) {
		container.logger.warn(`[facts] ${kind} fact API failed: ${error instanceof Error ? error.message : error}`);
		return null;
	}
}

/**
 * Tries `preferred` first and then the other sources, so a single API being down doesn't break the command.
 * @returns the fact and the kind it really is (it may differ from `preferred`), or null if every API failed
 */
export async function fetchFactWithFallback(preferred: FactKind) {
	for (const kind of [preferred, ...factKinds.filter((other) => other !== preferred)]) {
		const fact = await fetchFact(kind);
		if (fact) return { kind, fact };
	}
	return null;
}
