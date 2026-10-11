import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';
export const followupsTable = pgTable('management_followups', {
  runId: text('run_id').primaryKey(),
  action: text('action').notNull(),
  updatedBy: text('updated_by').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
