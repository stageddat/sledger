CREATE TABLE "count_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"guild_id" text NOT NULL,
	"channel_id" text NOT NULL,
	"number" integer NOT NULL,
	"user_id" text NOT NULL,
	"message_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "count_log_message_id_unique" UNIQUE("message_id")
);
--> statement-breakpoint
CREATE TABLE "counter" (
	"channel_id" text PRIMARY KEY NOT NULL,
	"guild_id" text NOT NULL,
	"next_number" integer DEFAULT 0 NOT NULL,
	"last_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "count_log_channel_id_idx" ON "count_log" USING btree ("channel_id");--> statement-breakpoint
CREATE INDEX "counter_guild_id_idx" ON "counter" USING btree ("guild_id");