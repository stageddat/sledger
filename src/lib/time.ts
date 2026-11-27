/** Timezone of the community: the daily fact hour and "today" for On this day both follow it. */
export const botTimeZone = 'Europe/Madrid';

const localParts = new Intl.DateTimeFormat('en-CA', {
	timeZone: botTimeZone,
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	hourCycle: 'h23'
});

/** Current local date ("YYYY-MM-DD") and hour in botTimeZone, whatever timezone the server runs in. */
export function localNow(now = new Date()) {
	const parts = Object.fromEntries(localParts.formatToParts(now).map((part) => [part.type, part.value]));
	return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}
