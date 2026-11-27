import { ApplyOptions } from '@sapphire/decorators';
import { Events, Listener } from '@sapphire/framework';
import { dailyFactHour, getPendingDailyFacts, localNow, postDailyFact } from '../lib/dailyFact';

const checkIntervalMs = 60_000;

/**
 * Checks once a minute whether any guild is due its daily fact. "Due" means it's past the hour and today's fact
 * hasn't gone out, so if the bot was down at 17:00 it still posts as soon as it's back.
 */
@ApplyOptions<Listener.Options>({ event: Events.ClientReady, once: true })
export class DailyFactSchedulerListener extends Listener<typeof Events.ClientReady> {
	#running = false;

	public override run() {
		void this.check();
		setInterval(() => void this.check(), checkIntervalMs);
	}

	private async check() {
		// A slow run (APIs timing out) must not overlap with the next tick
		if (this.#running) return;
		this.#running = true;

		try {
			const { date, hour } = localNow();
			if (hour < dailyFactHour) return;

			for (const config of await getPendingDailyFacts(date)) {
				const number = await postDailyFact(config).catch((error) => {
					this.container.logger.error(`[dailyFact] Failed to post for guild ${config.guildId}`, error);
					return null;
				});
				if (number !== null) this.container.logger.info(`[dailyFact] Posted fact #${number} in guild ${config.guildId}`);
			}
		} catch (error) {
			this.container.logger.error('[dailyFact] Scheduler check failed', error);
		} finally {
			this.#running = false;
		}
	}
}
