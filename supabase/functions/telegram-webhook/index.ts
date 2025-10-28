// Deno / Supabase Edge Function — telegram-webhook
// Menangani /start (+ payload referral), balas tombol "Buka Aplikasi" (web_app)

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

type TGUser = { id: number; first_name?: string; username?: string };
type TGChat = { id: number; type: string };
type TGMessage = { message_id: number; from?: TGUser; chat: TGChat; text?: string };
type TGUpdate = { update_id: number; message?: TGMessage };

const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
const WEBAPP_URL = Deno.env.get("WEBAPP_URL") || ""; // ex: https://yourapp.vercel.app
const WEBHOOK_SECRET = Deno.env.get("TELEGRAM_WEBHOOK_SECRET") || ""; // bebas, tapi sama dengan setWebhook

if (!BOT_TOKEN || !WEBAPP_URL || !WEBHOOK_SECRET) {
  console.warn("Missing env: TELEGRAM_BOT_TOKEN / WEBAPP_URL / TELEGRAM_WEBHOOK_SECRET");
}

const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

async function tgSendMessage(chat_id: number, text: string, reply_markup?: unknown) {
  await fetch(`${TG_API}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id,
      text,
      parse_mode: "HTML",
      reply_markup,
      disable_web_page_preview: true,
    }),
  });
}

function startKeyboard(payload?: string) {
  // Tombol langsung buka WebApp di Telegram
  const url = payload ? `${WEBAPP_URL}?ref=${encodeURIComponent(payload)}` : WEBAPP_URL;
  return {
    inline_keyboard: [
      [{ text: "🚀 Buka Aplikasi", web_app: { url } }],
    ],
  };
}

serve(async (req) => {
  // Verifikasi secret header dari Telegram
  const secret = req.headers.get("x-telegram-bot-api-secret-token");
  if (WEBHOOK_SECRET && secret !== WEBHOOK_SECRET) {
    return new Response("unauthorized", { status: 401 });
  }

  let update: TGUpdate | null = null;
  try {
    update = await req.json();
  } catch {
    return new Response("ok", { status: 200 });
  }

  const msg = update?.message;
  const text = msg?.text?.trim() || "";
  const chatId = msg?.chat.id;

  // Hanya handle message text sederhana
  if (chatId && text.startsWith("/start")) {
    // Deep link: /start <payload>
    const payload = text.split(" ").slice(1).join(" ").trim() || undefined;
    const first = msg?.from?.first_name || "teman";

    const welcome =
      `Halo <b>${first}</b>! 🎉\n\n` +
      `Klik tombol di bawah untuk membuka aplikasi. ` +
      `Kamu bisa mulai claim <b>Daily Check-In</b>, nonton <b>Rewarded Ads</b>, dan invite teman.`;

    await tgSendMessage(chatId, welcome, startKeyboard(payload));
  }

  // Selalu balas 200 agar Telegram tidak retry
  return new Response("ok", { status: 200 });
});
