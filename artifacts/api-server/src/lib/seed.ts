import { db, botConfigTable, messageRulesTable } from "@workspace/db";
import { logger } from "./logger";

const DEFAULT_CONFIG = [
  { key: "bot_enabled", value: "true" },
  { key: "api_version", value: process.env.WHATSAPP_API_VERSION ?? "v23.0" },
  { key: "phone_number_id", value: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "" },
  { key: "verify_token", value: process.env.WHATSAPP_VERIFY_TOKEN ?? "" },
];

const DEFAULT_RULES = [
  {
    keyword: "hello",
    matchType: "contains",
    replyText: "Hi there! How can I help you today?",
    isActive: true,
    priority: 10,
  },
  {
    keyword: "help",
    matchType: "contains",
    replyText: "Sure! Send us your question and we will get back to you shortly.",
    isActive: true,
    priority: 5,
  },
  {
    keyword: "bye",
    matchType: "contains",
    replyText: "Goodbye! Have a great day!",
    isActive: true,
    priority: 5,
  },
];

export async function seedDatabase(): Promise<void> {
  try {
    for (const cfg of DEFAULT_CONFIG) {
      await db
        .insert(botConfigTable)
        .values(cfg)
        .onConflictDoNothing({ target: botConfigTable.key });
    }
    logger.info("Bot config seeded");

    const existingRules = await db.select().from(messageRulesTable);
    if (existingRules.length === 0) {
      await db.insert(messageRulesTable).values(DEFAULT_RULES);
      logger.info("Default message rules seeded");
    }
  } catch (err) {
    logger.error({ err }, "Seed failed");
  }
}
