import { Router, type IRouter } from "express";
import { db, messageLogTable } from "@workspace/db";
import { eq, count, gte, and, sql } from "drizzle-orm";
import {
  ListMessagesQueryParams,
  ListMessagesResponse,
  SendMessageBody,
  GetMessageStatsResponse,
} from "@workspace/api-zod";
import { sendWhatsAppMessage } from "../lib/whatsapp";

const router: IRouter = Router();

router.get("/messages", async (req, res): Promise<void> => {
  const params = ListMessagesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { limit = 50, offset = 0, direction } = params.data;

  const whereClause = direction ? eq(messageLogTable.direction, direction) : undefined;

  const messages = await db
    .select()
    .from(messageLogTable)
    .where(whereClause)
    .orderBy(sql`${messageLogTable.createdAt} DESC`)
    .limit(limit)
    .offset(offset);

  const [totalRow] = await db
    .select({ count: count() })
    .from(messageLogTable)
    .where(whereClause);

  res.json(
    ListMessagesResponse.parse({
      items: messages,
      total: totalRow?.count ?? 0,
    }),
  );
});

router.post("/messages", async (req, res): Promise<void> => {
  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { to, message } = parsed.data;

  let waMessageId: string | null = null;
  let status = "sent";
  try {
    waMessageId = await sendWhatsAppMessage(to, message);
    if (waMessageId === null) {
      status = "failed";
    }
  } catch (_err) {
    status = "failed";
  }

  const [logged] = await db
    .insert(messageLogTable)
    .values({
      direction: "outbound",
      fromNumber: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "bot",
      toNumber: to,
      messageText: message,
      waMessageId: waMessageId ?? undefined,
      status,
    })
    .returning();

  res.status(201).json(logged);
});

router.get("/messages/stats", async (req, res): Promise<void> => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [totalInboundRow] = await db
    .select({ count: count() })
    .from(messageLogTable)
    .where(eq(messageLogTable.direction, "inbound"));

  const [totalOutboundRow] = await db
    .select({ count: count() })
    .from(messageLogTable)
    .where(eq(messageLogTable.direction, "outbound"));

  const [todayInboundRow] = await db
    .select({ count: count() })
    .from(messageLogTable)
    .where(and(
      eq(messageLogTable.direction, "inbound"),
      gte(messageLogTable.createdAt, todayStart),
    ));

  const [todayOutboundRow] = await db
    .select({ count: count() })
    .from(messageLogTable)
    .where(and(
      eq(messageLogTable.direction, "outbound"),
      gte(messageLogTable.createdAt, todayStart),
    ));

  const recentMessages = await db
    .select()
    .from(messageLogTable)
    .orderBy(sql`${messageLogTable.createdAt} DESC`)
    .limit(10);

  res.json(
    GetMessageStatsResponse.parse({
      totalInbound: totalInboundRow?.count ?? 0,
      totalOutbound: totalOutboundRow?.count ?? 0,
      todayInbound: todayInboundRow?.count ?? 0,
      todayOutbound: todayOutboundRow?.count ?? 0,
      recentMessages,
    }),
  );
});

export default router;
