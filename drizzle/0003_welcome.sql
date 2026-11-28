CREATE TABLE "welcome_config" (
	"guild_id" text PRIMARY KEY NOT NULL,
	"channel_id" text NOT NULL,
	"log_channel_id" text,
	"join_role_ids" text[] DEFAULT '{}' NOT NULL,
	"staff_role_id" text
);
