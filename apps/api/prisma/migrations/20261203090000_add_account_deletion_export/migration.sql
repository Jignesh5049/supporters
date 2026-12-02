-- Account deletion and data export (backend spec, Security: Data protection).

-- AlterEnum
ALTER TYPE "otp_purpose" ADD VALUE IF NOT EXISTS 'account_delete';
ALTER TYPE "ledger_entry_type" ADD VALUE IF NOT EXISTS 'forfeiture';

-- CreateEnum
CREATE TYPE "account_deletion_status" AS ENUM ('pending', 'processing', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "data_export_status" AS ENUM ('queued', 'processing', 'ready', 'failed');

-- CreateTable
CREATE TABLE "account_deletions" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "user_id" UUID NOT NULL,
    "status" "account_deletion_status" NOT NULL DEFAULT 'pending',
    "scheduled_for" TIMESTAMPTZ(6) NOT NULL,
    "forfeit_paise" BIGINT NOT NULL DEFAULT 0,
    "claimed_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "account_deletions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_exports" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "user_id" UUID NOT NULL,
    "status" "data_export_status" NOT NULL DEFAULT 'queued',
    "object_key" TEXT,
    "size_bytes" INTEGER,
    "failure_reason" TEXT,
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "data_exports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_account_deletions_one_open_per_user" ON "account_deletions"("user_id") WHERE (status IN ('pending', 'processing'));

-- CreateIndex
CREATE INDEX "idx_account_deletions_status_scheduled_for" ON "account_deletions"("status", "scheduled_for");

-- CreateIndex
CREATE UNIQUE INDEX "uq_data_exports_one_open_per_user" ON "data_exports"("user_id") WHERE (status IN ('queued', 'processing'));

-- CreateIndex
CREATE INDEX "idx_data_exports_user_id_id" ON "data_exports"("user_id", "id");

-- CreateIndex
CREATE INDEX "idx_data_exports_expires_at" ON "data_exports"("expires_at") WHERE (object_key IS NOT NULL);

-- AddForeignKey
ALTER TABLE "account_deletions" ADD CONSTRAINT "account_deletions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_exports" ADD CONSTRAINT "data_exports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- An erased account keeps its row (the ledger, payments and audit log point at it) with a
-- placeholder in place of the phone number: deleted:<user id>. Real numbers stay +91 only.
ALTER TABLE "users" DROP CONSTRAINT "ck_users_phone_in_e164";
ALTER TABLE "users" ADD CONSTRAINT "ck_users_phone_in_e164"
  CHECK ("phone" ~ '^\+91[6-9][0-9]{9}$' OR "phone" ~ '^deleted:[0-9a-f-]{36}$');

-- Payout destinations stay immutable, except while the erasure job scrubs them
-- (`SET LOCAL app.account_erasure = 'on'` inside its transaction).
CREATE OR REPLACE FUNCTION "payout_accounts_immutable_destination"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF coalesce(current_setting('app.account_erasure', true), '') = 'on' THEN
    RETURN NEW;
  END IF;
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.method IS DISTINCT FROM OLD.method
     OR NEW.holder_name IS DISTINCT FROM OLD.holder_name
     OR NEW.destination_enc IS DISTINCT FROM OLD.destination_enc
     OR NEW.destination_hash IS DISTINCT FROM OLD.destination_hash
     OR NEW.masked_destination IS DISTINCT FROM OLD.masked_destination THEN
    RAISE EXCEPTION 'payout destinations are immutable: add a new version';
  END IF;
  RETURN NEW;
END;
$$;
