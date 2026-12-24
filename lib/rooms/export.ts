import type { Message } from "@/lib/repositories/messages";

const time = new Intl.DateTimeFormat("he-IL", {
  timeZone: "Asia/Jerusalem",
  dateStyle: "short",
  timeStyle: "short",
});

// The conversation as a plain text file (SPEC §4.6): sender, time and content.
// Deleted messages and unfinished AI answers are left out.
export function formatConversation(
  roomName: string,
  messages: Message[],
  names: Map<string, string>,
): string {
  const lines = messages
    .filter((m) => !m.deleted_at && m.status === "complete")
    .map((m) => {
      const sender =
        m.sender_type === "ai"
          ? "עוזר AI"
          : m.sender_type === "system"
            ? "מערכת"
            : (names.get(m.sender_id ?? "") ?? "סטודנט/ית");
      return `[${time.format(new Date(m.created_at))}] ${sender}:\n${m.content}\n`;
    });
  return [`שיחת החדר: ${roomName}`, "", ...lines].join("\n");
}
