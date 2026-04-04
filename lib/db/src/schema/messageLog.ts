import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const messageLogTable = pgTable("message_log", {
  id: serial("id").primaryKey(),
  direction: text("direction").notNull(), // 'inbound' | 'outbound'
  fromNumber: text("from_number").notNull(),
  toNumber: text("to_number").notNull(),
  messageText: text("message_text").notNull(),
  waMessageId: text("wa_message_id"),
  status: text("status").notNull().default("delivered"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMessageLogSchema = createInsertSchema(messageLogTable).omit({
  id: true,
  createdAt: true,
});
export type InsertMessageLog = z.infer<typeof insertMessageLogSchema>;
export type MessageLog = typeof messageLogTable.$inferSelect;
