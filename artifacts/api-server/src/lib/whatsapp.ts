import axios from "axios";
import { logger } from "./logger";

const BASE_URL = "https://graph.facebook.com";

function getConfig() {
  return {
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN ?? "",
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "",
    apiVersion: process.env.WHATSAPP_API_VERSION ?? "v23.0",
  };
}

export async function sendWhatsAppMessage(to: string, message: string): Promise<string | null> {
  const { accessToken, phoneNumberId, apiVersion } = getConfig();

  if (!accessToken || !phoneNumberId) {
    logger.warn("WhatsApp credentials not configured — message not sent");
    return null;
  }

  try {
    const response = await axios.post<{ messages: Array<{ id: string }> }>(
      `${BASE_URL}/${apiVersion}/${phoneNumberId}/messages`,
      {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "text",
        text: { body: message },
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      },
    );
    const waMessageId = response.data?.messages?.[0]?.id ?? null;
    logger.info({ to, waMessageId }, "WhatsApp message sent");
    return waMessageId;
  } catch (error) {
    const errData = axios.isAxiosError(error) ? error.response?.data : String(error);
    logger.error({ error: errData, to }, "Failed to send WhatsApp message");
    throw error;
  }
}

export function matchesRule(
  text: string,
  keyword: string,
  matchType: string,
): boolean {
  const normalizedText = text.toLowerCase().trim();
  const normalizedKeyword = keyword.toLowerCase().trim();
  switch (matchType) {
    case "exact":
      return normalizedText === normalizedKeyword;
    case "starts_with":
      return normalizedText.startsWith(normalizedKeyword);
    case "contains":
    default:
      return normalizedText.includes(normalizedKeyword);
  }
}
