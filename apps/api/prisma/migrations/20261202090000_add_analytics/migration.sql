-- CreateEnum
CREATE TYPE "analytics_event_type" AS ENUM ('profile_view', 'listing_click', 'post_impression');

-- CreateTable
CREATE TABLE "analytics_events" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "type" "analytics_event_type" NOT NULL,
    "business_id" UUID NOT NULL,
    "target_id" UUID NOT NULL,
    "viewer_key" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_daily" (
    "business_id" UUID NOT NULL,
    "day" DATE NOT NULL,
    "profile_views" INTEGER NOT NULL DEFAULT 0,
    "listing_clicks" INTEGER NOT NULL DEFAULT 0,
    "post_impressions" INTEGER NOT NULL DEFAULT 0,
    "enquiries" INTEGER NOT NULL DEFAULT 0,
    "follows" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "analytics_daily_pkey" PRIMARY KEY ("business_id","day")
);

-- CreateIndex
CREATE INDEX "idx_analytics_events_business_id_day" ON "analytics_events"("business_id", "day");

-- CreateIndex
CREATE INDEX "idx_analytics_events_occurred_at" ON "analytics_events"("occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_analytics_events_dedup" ON "analytics_events"("type", "target_id", "viewer_key", "day");

-- CreateIndex
CREATE INDEX "idx_analytics_daily_day" ON "analytics_daily"("day");

-- AddForeignKey
ALTER TABLE "analytics_events" ADD CONSTRAINT "analytics_events_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_daily" ADD CONSTRAINT "analytics_daily_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

