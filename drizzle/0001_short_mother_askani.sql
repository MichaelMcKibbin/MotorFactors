CREATE TABLE "customer_price_level_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"previous_level" "price_level" NOT NULL,
	"new_level" "price_level" NOT NULL,
	"changed_by_user_id" uuid NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"customer_version" integer NOT NULL,
	CONSTRAINT "customer_price_level_history_changed_check" CHECK ("customer_price_level_history"."previous_level" <> "customer_price_level_history"."new_level")
);
--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "customer_price_level_history" ADD CONSTRAINT "customer_price_level_history_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_price_level_history" ADD CONSTRAINT "customer_price_level_history_changed_by_user_id_users_id_fk" FOREIGN KEY ("changed_by_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "customer_price_level_history_changed_at_idx" ON "customer_price_level_history" USING btree ("changed_at");--> statement-breakpoint
CREATE INDEX "customer_price_level_history_customer_id_idx" ON "customer_price_level_history" USING btree ("customer_id");