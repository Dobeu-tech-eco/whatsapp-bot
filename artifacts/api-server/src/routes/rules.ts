import { Router, type IRouter } from "express";
import { db, messageRulesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListRulesResponse,
  CreateRuleBody,
  GetRuleParams,
  GetRuleResponse,
  UpdateRuleParams,
  UpdateRuleBody,
  UpdateRuleResponse,
  DeleteRuleParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/rules", async (req, res): Promise<void> => {
  const rules = await db
    .select()
    .from(messageRulesTable)
    .orderBy(messageRulesTable.priority, messageRulesTable.createdAt);

  res.json(ListRulesResponse.parse({ items: rules }));
});

router.post("/rules", async (req, res): Promise<void> => {
  const parsed = CreateRuleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [rule] = await db
    .insert(messageRulesTable)
    .values({
      keyword: parsed.data.keyword,
      matchType: parsed.data.matchType ?? "contains",
      replyText: parsed.data.replyText,
      isActive: parsed.data.isActive ?? true,
      priority: parsed.data.priority ?? 0,
    })
    .returning();

  res.status(201).json(GetRuleResponse.parse(rule));
});

router.get("/rules/:id", async (req, res): Promise<void> => {
  const params = GetRuleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [rule] = await db
    .select()
    .from(messageRulesTable)
    .where(eq(messageRulesTable.id, params.data.id));

  if (!rule) {
    res.status(404).json({ error: "Rule not found" });
    return;
  }

  res.json(GetRuleResponse.parse(rule));
});

router.patch("/rules/:id", async (req, res): Promise<void> => {
  const params = UpdateRuleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateRuleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Partial<typeof messageRulesTable.$inferInsert> = {};
  if (parsed.data.keyword !== undefined) updateData.keyword = parsed.data.keyword;
  if (parsed.data.matchType !== undefined) updateData.matchType = parsed.data.matchType;
  if (parsed.data.replyText !== undefined) updateData.replyText = parsed.data.replyText;
  if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
  if (parsed.data.priority !== undefined) updateData.priority = parsed.data.priority;

  const [rule] = await db
    .update(messageRulesTable)
    .set(updateData)
    .where(eq(messageRulesTable.id, params.data.id))
    .returning();

  if (!rule) {
    res.status(404).json({ error: "Rule not found" });
    return;
  }

  res.json(UpdateRuleResponse.parse(rule));
});

router.delete("/rules/:id", async (req, res): Promise<void> => {
  const params = DeleteRuleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(messageRulesTable)
    .where(eq(messageRulesTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Rule not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
