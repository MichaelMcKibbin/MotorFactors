CREATE TYPE "public"."price_level" AS ENUM('BRONZE', 'SILVER', 'GOLD');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('STAFF', 'CUSTOMER');--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_name" text NOT NULL,
	"price_level" "price_level" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"part_number" text NOT NULL,
	"description" text NOT NULL,
	"list_price_cents" integer NOT NULL,
	"stock_quantity" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "parts_list_price_non_negative" CHECK ("parts"."list_price_cents" >= 0),
	CONSTRAINT "parts_stock_quantity_non_negative" CHECK ("parts"."stock_quantity" >= 0)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"display_name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "user_role" NOT NULL,
	"customer_account_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_customer_role_check" CHECK (("users"."role" = 'STAFF' AND "users"."customer_account_id" IS NULL) OR ("users"."role" = 'CUSTOMER' AND "users"."customer_account_id" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_customer_account_id_customers_id_fk" FOREIGN KEY ("customer_account_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "parts_part_number_unique" ON "parts" USING btree ("part_number");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "users" USING btree ("email");