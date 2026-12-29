import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Optional cloud backups. The game itself is offline-first and lives on the device.
export const saves = pgTable("saves", {
  id: text("id").primaryKey(),
  data: jsonb("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
