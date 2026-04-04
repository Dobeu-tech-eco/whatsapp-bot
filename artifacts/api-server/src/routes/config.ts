import { Router, type IRouter } from "express";
import { db, botConfigTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateConfigBody, GetConfigResponse, UpdateConfigResponse } from "@workspace/api-zod";

const router: IRouter = Router();

type ConfigRow = { key: string; value: string; updatedAt: Date };

async function getConfigRows(): Promise<ConfigRow[]> {
  return db.select().from(botConfigTable);
}

function buildConfigResponse(rows: ConfigRow[]) {
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const items = rows.map((r) => ({
    key: r.key,
    value: r.value,
    updatedAt: r.updatedAt.toISOString(),
  }));
  return {
    items,
    botEnabled: map["bot_enabled"] !== "false",
    phoneNumberId: map["phone_number_id"] ?? null,
    apiVersion: map["api_version"] ?? "v23.0",
  };
}

router.get("/config", async (req, res): Promise<void> => {
  const rows = await getConfigRows();
  res.json(GetConfigResponse.parse(buildConfigResponse(rows)));
});

router.patch("/config", async (req, res): Promise<void> => {
  const parsed = UpdateConfigBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { botEnabled, phoneNumberId, apiVersion, verifyToken } = parsed.data;

  const updates: Array<{ key: string; value: string }> = [];

  if (botEnabled !== undefined) {
    updates.push({ key: "bot_enabled", value: String(botEnabled) });
  }
  if (phoneNumberId !== undefined) {
    updates.push({ key: "phone_number_id", value: phoneNumberId });
  }
  if (apiVersion !== undefined) {
    updates.push({ key: "api_version", value: apiVersion });
  }
  if (verifyToken !== undefined) {
    updates.push({ key: "verify_token", value: verifyToken });
  }

  for (const update of updates) {
    await db
      .insert(botConfigTable)
      .values(update)
      .onConflictDoUpdate({
        target: botConfigTable.key,
        set: { value: update.value },
      });
  }

  const rows = await getConfigRows();
  res.json(UpdateConfigResponse.parse(buildConfigResponse(rows)));
});

export default router;
