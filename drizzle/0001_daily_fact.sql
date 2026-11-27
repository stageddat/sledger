CREATE TABLE "daily_fact" (
	"guild_id" text PRIMARY KEY NOT NULL,
	"channel_id" text NOT NULL,
	"role_id" text,
	"next_number" integer DEFAULT 1 NOT NULL,
	"last_sent_on" date
);
