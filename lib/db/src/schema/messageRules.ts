import { pgTable, serial, text, boolean, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const messageRulesTable = pgTable("message_rules", {
  id: serial("id").primaryKey(),
  keyword: text("keyword").notNull(),
  matchType: text("match_type").notNull().default("contains"), // 'exact' | 'contains' | 'starts_with'
  replyText: text("reply_text").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  priority: integer("priority").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertMessageRuleSchema = createInsertSchema(messageRulesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertMessageRule = z.infer<typeof insertMessageRuleSchema>;
export type MessageRule = typeof messageRulesTable.$inferSelect;
