CREATE TABLE "verification_ban" (
	"guild_id" text NOT NULL,
	"user_id" text NOT NULL,
	"reason" text,
	"banned_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "verification_ban_guild_id_user_id_pk" PRIMARY KEY("guild_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "verification_config" (
	"guild_id" text PRIMARY KEY NOT NULL,
	"verified_role_id" text NOT NULL,
	"unverified_role_id" text,
	"log_channel_id" text
);
