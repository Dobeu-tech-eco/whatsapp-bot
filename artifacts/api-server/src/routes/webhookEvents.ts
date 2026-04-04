import { Router, type IRouter } from "express";
import { db, webhookEventsTable } from "@workspace/db";
import { count, sql } from "drizzle-orm";
import { ListWebhookEventsQueryParams, ListWebhookEventsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/webhook-events", async (req, res): Promise<void> => {
  const params = ListWebhookEventsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { limit = 50, offset = 0 } = params.data;

  const events = await db
    .select()
    .from(webhookEventsTable)
    .orderBy(sql`${webhookEventsTable.createdAt} DESC`)
    .limit(limit)
    .offset(offset);

  const [totalRow] = await db.select({ count: count() }).from(webhookEventsTable);

  res.json(
    ListWebhookEventsResponse.parse({
      items: events,
      total: totalRow?.count ?? 0,
    }),
  );
});

export default router;
