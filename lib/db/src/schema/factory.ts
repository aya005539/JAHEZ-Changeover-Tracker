import { pgTable, text, jsonb, timestamp, boolean, primaryKey } from 'drizzle-orm/pg-core';
export const factorySettingsTable = pgTable('factory_settings', {
  id: text('id').primaryKey(),
  settings: jsonb('settings').notNull(),
});
export const factoryLogosTable = pgTable('factory_logos', {
  path: text('path').primaryKey(),
  ready: boolean('ready').default(false).notNull(),
});
export const broadcastsTable = pgTable('broadcasts', {
  id: text('id').primaryKey(),
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  createdBy: text('created_by').notNull(),
});
export const broadcastReadsTable = pgTable('broadcast_reads', {
  messageId: text('message_id').notNull().references(() => broadcastsTable.id, { onDelete: 'cascade' }),
  recipient: text('recipient').notNull(),
}, table => [primaryKey({ columns: [table.messageId, table.recipient] })]);
export const insightsTable = pgTable('operational_insights', {
  fingerprint: text('fingerprint').primaryKey(),
  result: jsonb('result').notNull(),
});
