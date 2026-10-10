import { pgTable, text, jsonb, timestamp } from 'drizzle-orm/pg-core';

export const reportsTable = pgTable('saved_reports', {
  id: text('id').primaryKey(),
  snapshot: jsonb('snapshot').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
