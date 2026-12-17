CREATE TABLE "training_protocols" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"weeks" smallint NOT NULL,
	"sessions_per_week" smallint NOT NULL,
	"phases" jsonb NOT NULL,
	"mains" jsonb NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "training_protocols" ADD CONSTRAINT "training_protocols_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "training_protocols_one_active" ON "training_protocols" USING btree ("user_id") WHERE "training_protocols"."ended_at" is null;