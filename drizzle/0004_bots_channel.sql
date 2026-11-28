CREATE TABLE "bots_channel" (
	"guild_id" text PRIMARY KEY NOT NULL,
	"channel_id" text NOT NULL,
	CONSTRAINT "bots_channel_channel_id_unique" UNIQUE("channel_id")
);
