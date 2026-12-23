import type { KVNamespaceLike } from "./types";

export type QuoteRecord = {
  id: string;
  name: string;
  phone: string;
  email: string;
  businessType: string | null;
  message: string | null;
  createdAt: string;
  respondedAt: string | null;
};

export type ChatMessageRecord = {
  id: number;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export type ChatRecord = {
  id: string;
  createdAt: string;
  lastMessageAt: string;
  messages: ChatMessageRecord[];
};

export type DailyStats = {
  visits: number;
  interactions: number;
};

const REVERSE_TIME_MAX = 9_999_999_999_999;
const STATS_TTL_SECONDS = 60 * 60 * 24 * 400;

function reverseTimeKey(prefix: "quotes" | "chats", id: string): string {
  const reverseTime = String(REVERSE_TIME_MAX - Date.now()).padStart(13, "0");
  return `${prefix}:${reverseTime}:${id}`;
}

export async function putQuote(
  kv: KVNamespaceLike,
  quote: QuoteRecord,
): Promise<void> {
  const key = reverseTimeKey("quotes", quote.id);
  const openKey = `open-quotes:${key.slice("quotes:".length)}`;
  await Promise.all([
    kv.put(key, JSON.stringify(quote)),
    kv.put(`quote-id:${quote.id}`, JSON.stringify(key)),
    kv.put(`quote-open-id:${quote.id}`, JSON.stringify(openKey)),
    kv.put(openKey, JSON.stringify(quote.id)),
  ]);
}

export async function getQuote(
  kv: KVNamespaceLike,
  id: string,
): Promise<QuoteRecord | null> {
  const key = await kv.get<string>(`quote-id:${id}`, { type: "json" });
  if (!key) return null;
  return kv.get<QuoteRecord>(key, { type: "json" });
}

export async function saveQuote(
  kv: KVNamespaceLike,
  quote: QuoteRecord,
): Promise<void> {
  const key = await kv.get<string>(`quote-id:${quote.id}`, { type: "json" });
  if (!key) throw new Error("Quote index is missing");
  await kv.put(key, JSON.stringify(quote));
  if (quote.respondedAt) {
    const openKey = await kv.get<string>(`quote-open-id:${quote.id}`, {
      type: "json",
    });
    if (openKey) {
      await Promise.all([
        kv.delete(openKey),
        kv.delete(`quote-open-id:${quote.id}`),
      ]);
    }
  }
}

export async function putChat(
  kv: KVNamespaceLike,
  chat: ChatRecord,
  existingKey?: string,
): Promise<void> {
  const key = existingKey ?? reverseTimeKey("chats", chat.id);
  await Promise.all([
    kv.put(key, JSON.stringify(chat)),
    kv.put(`chat-id:${chat.id}`, JSON.stringify(key)),
  ]);
}

export async function getChatEntry(
  kv: KVNamespaceLike,
  id: string,
): Promise<{ key: string; chat: ChatRecord } | null> {
  const key = await kv.get<string>(`chat-id:${id}`, { type: "json" });
  if (!key) return null;
  const chat = await kv.get<ChatRecord>(key, { type: "json" });
  return chat ? { key, chat } : null;
}

async function listKeys(
  kv: KVNamespaceLike,
  prefix: string,
  limit: number,
): Promise<string[]> {
  const page = await kv.list({ prefix, limit });
  return page.keys.map((key) => key.name);
}

export async function getRecentQuotes(
  kv: KVNamespaceLike,
  limit = 100,
): Promise<QuoteRecord[]> {
  const keys = await listKeys(kv, "quotes:", limit);
  const records = await Promise.all(
    keys.map((key) => kv.get<QuoteRecord>(key, { type: "json" })),
  );
  return records
    .filter((record): record is QuoteRecord => record !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getRecentChats(
  kv: KVNamespaceLike,
  limit = 100,
): Promise<ChatRecord[]> {
  const keys = await listKeys(kv, "chats:", limit);
  const records = await Promise.all(
    keys.map((key) => kv.get<ChatRecord>(key, { type: "json" })),
  );
  return records
    .filter((record): record is ChatRecord => record !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function countKeys(
  kv: KVNamespaceLike,
  prefix: string,
): Promise<number> {
  let count = 0;
  let cursor: string | undefined;
  while (true) {
    const options: { prefix: string; limit: number; cursor?: string } = {
      prefix,
      limit: 1000,
    };
    if (cursor) options.cursor = cursor;
    const page = await kv.list(options);
    count += page.keys.length;
    if (page.list_complete || !page.cursor) return count;
    cursor = page.cursor;
  }
}

export async function recordSiteEvent(
  kv: KVNamespaceLike,
  eventName: string,
): Promise<void> {
  const day = new Date().toISOString().slice(0, 10);
  const key = `stats:${day}`;
  const current = (await kv.get<DailyStats>(key, { type: "json" })) ?? {
    visits: 0,
    interactions: 0,
  };
  if (eventName === "page_view") current.visits += 1;
  else current.interactions += 1;
  await kv.put(key, JSON.stringify(current), {
    expirationTtl: STATS_TTL_SECONDS,
  });
}

export async function getRecentStats(
  kv: KVNamespaceLike,
  days = 30,
): Promise<DailyStats> {
  const dateKeys = Array.from({ length: days }, (_, offset) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - offset);
    return `stats:${date.toISOString().slice(0, 10)}`;
  });
  const daily = await Promise.all(
    dateKeys.map((key) => kv.get<DailyStats>(key, { type: "json" })),
  );
  return daily.reduce<DailyStats>(
    (total, entry) => ({
      visits: total.visits + (entry?.visits ?? 0),
      interactions: total.interactions + (entry?.interactions ?? 0),
    }),
    { visits: 0, interactions: 0 },
  );
}
