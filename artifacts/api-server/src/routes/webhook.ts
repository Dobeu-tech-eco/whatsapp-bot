import { Router, type IRouter } from "express";
import { db, webhookEventsTable, messageLogTable, messageRulesTable, botConfigTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { ReceiveWebhookResponse, VerifyWebhookQueryParams } from "@workspace/api-zod";
import { sendWhatsAppMessage, matchesRule } from "../lib/whatsapp";

const router: IRouter = Router();

router.get("/webhook", async (req, res): Promise<void> => {
  const params = VerifyWebhookQueryParams.safeParse(req.query);

  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  const envToken =
    process.env.VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN;

  if (mode === "subscribe" && token === envToken && envToken) {
    req.log.info("Webhook verified successfully");
    res.status(200).send(challenge);
    return;
  }

  // Also check DB config for verify token
  const [configRow] = await db
    .select()
    .from(botConfigTable)
    .where(eq(botConfigTable.key, "verify_token"));

  if (mode === "subscribe" && configRow && token === configRow.value) {
    req.log.info("Webhook verified via DB config");
    res.status(200).send(challenge);
    return;
  }

  req.log.warn({ mode, token }, "Webhook verification failed");
  res.sendStatus(403);
});

router.post("/webhook", async (req, res): Promise<void> => {
  const body = req.body as Record<string, unknown>;

  // Always respond 200 quickly to Meta
  res.status(200).json(ReceiveWebhookResponse.parse({ status: "EVENT_RECEIVED" }));

  // Store raw event
  try {
    await db.insert(webhookEventsTable).values({
      eventType: String((body as Record<string, unknown>).object ?? "unknown"),
      rawPayload: body,
      processedAt: new Date(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to store webhook event");
  }

  if ((body as Record<string, unknown>).object !== "whatsapp_business_account") {
    return;
  }

  // Check if bot is enabled
  const [botEnabledRow] = await db
    .select()
    .from(botConfigTable)
    .where(eq(botConfigTable.key, "bot_enabled"));

  if (botEnabledRow?.value === "false") {
    req.log.info("Bot is disabled, skipping message processing");
    return;
  }

  const entries = (body as Record<string, unknown[]>).entry ?? [];
  for (const entry of entries as Record<string, unknown[]>[]) {
    const changes = entry.changes ?? [];
    for (const change of changes as Record<string, unknown>[]) {
      if (change.field !== "messages") continue;
      const value = change.value as Record<string, unknown>;
      const messages = (value.messages ?? []) as Record<string, unknown>[];

      for (const message of messages) {
        if (message.type !== "text") continue;

        const from = String(message.from ?? "");
        const toNumber = String((value.metadata as Record<string, string>)?.display_phone_number ?? "");
        const text = (message.text as Record<string, string>)?.body ?? "";
        const waMessageId = String(message.id ?? "");

        req.log.info({ from, text }, "Received WhatsApp message");

        // Log inbound message
        try {
          await db.insert(messageLogTable).values({
            direction: "inbound",
            fromNumber: from,
            toNumber,
            messageText: text,
            waMessageId,
            status: "received",
          });
        } catch (err) {
          req.log.error({ err }, "Failed to log inbound message");
        }

        // Find matching rule
        const rules = await db
          .select()
          .from(messageRulesTable)
          .where(eq(messageRulesTable.isActive, true));

        const sortedRules = rules.sort((a, b) => b.priority - a.priority);
        const matchedRule = sortedRules.find((rule) =>
          matchesRule(text, rule.keyword, rule.matchType),
        );

        if (matchedRule) {
          try {
            const outboundId = await sendWhatsAppMessage(from, matchedRule.replyText);
            await db.insert(messageLogTable).values({
              direction: "outbound",
              fromNumber: toNumber,
              toNumber: from,
              messageText: matchedRule.replyText,
              waMessageId: outboundId ?? undefined,
              status: "sent",
            });
          } catch (err) {
            req.log.error({ err }, "Failed to send auto-reply");
          }
        }
      }
    }
  }
});

export default router;
