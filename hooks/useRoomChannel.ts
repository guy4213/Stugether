"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

// The only place allowed to open Realtime channels: rooms, private chats
// (useConversationChannel) and the per-user notification stream.
// Swapping postgres_changes for broadcast later changes this file only.

// A private channel that joins before the session is loaded is rejected by the
// server, which answers only after several seconds and holds back every other
// join on the socket meanwhile. So: token first, then subscribe.
function withRealtimeAuth(supabase: ReturnType<typeof createClient>, subscribe: () => void) {
  void supabase.realtime.setAuth().finally(subscribe);
}

type RoomMessageRow = Record<string, unknown> & { id: string; room_id: string };

// Peer-to-peer events between the members on the room's private channel
// (Change Request 30.10.2026): WebRTC signaling for the call and whiteboard
// strokes. Sending needs can_post_in_room (realtime_topic_send policy), so a
// read-only room can't use them. Payloads are plain JSON; the sender is
// stamped by the caller, not trusted for anything beyond routing.
export type RoomBroadcastEvent = "call" | "wb";

type Handlers = {
  onMessageInsert?: (row: RoomMessageRow) => void;
  onMessageUpdate?: (row: RoomMessageRow) => void;
  // soft_delete_message broadcasts { id, room_id } — never content — because
  // other members' RLS hides the deleted row, so no postgres_changes UPDATE
  // reaches them.
  onMessageDeleted?: (messageId: string) => void;
  onExerciseInsert?: (row: RoomMessageRow) => void;
  onCallSignal?: (payload: Record<string, unknown>) => void;
  onWhiteboard?: (payload: Record<string, unknown>) => void;
  // delete_room / leave_room broadcast { room_id } when the room was deleted.
  onRoomDeleted?: () => void;
  // The channel came back after a drop: fetch what was missed meanwhile.
  onReconnect?: () => void;
};

export type ChannelStatus = "connecting" | "subscribed" | "error" | "closed";

// `presenceKey` is the current user's id: tracked on the room's private
// channel so every member sees who is connected right now (SPEC §4.6).
// `enabled: false` opens no channel at all.
export function useRoomChannel(
  roomId: string,
  presenceKey: string | null,
  handlers: Handlers,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const [status, setStatus] = useState<ChannelStatus>("connecting");
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const handlersRef = useRef(handlers);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const droppedRef = useRef(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    handlersRef.current = handlers;
  });

  // A channel that errors, times out or closes is rebuilt with backoff (1s →
  // 30s), like useUserNotifications below.
  useEffect(() => {
    if (!enabled) return;
    const supabase = createClient();
    const filter = `room_id=eq.${roomId}`;
    let disposed = false;
    let retryTimer: number | null = null;
    const { data: auth } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "TOKEN_REFRESHED" && session) {
        void supabase.realtime.setAuth(session.access_token);
      }
    });

    const channel: RealtimeChannel = supabase.channel(`room:${roomId}`, {
      config: { private: true, presence: { key: presenceKey ?? "" } },
    });
    channelRef.current = channel;

    channel
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter },
        (payload) => handlersRef.current.onMessageInsert?.(payload.new as RoomMessageRow),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages", filter },
        (payload) => handlersRef.current.onMessageUpdate?.(payload.new as RoomMessageRow),
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "room_exercises", filter },
        (payload) => handlersRef.current.onExerciseInsert?.(payload.new as RoomMessageRow),
      )
      .on("broadcast", { event: "message_deleted" }, ({ payload }) => {
        const id = (payload as { id?: unknown } | null)?.id;
        if (typeof id === "string") handlersRef.current.onMessageDeleted?.(id);
      })
      .on("broadcast", { event: "room_deleted" }, () => {
        handlersRef.current.onRoomDeleted?.();
      })
      .on("broadcast", { event: "call" }, ({ payload }) => {
        if (payload && typeof payload === "object") handlersRef.current.onCallSignal?.(payload);
      })
      .on("broadcast", { event: "wb" }, ({ payload }) => {
        if (payload && typeof payload === "object") handlersRef.current.onWhiteboard?.(payload);
      })
      .on("presence", { event: "sync" }, () => {
        setOnlineUserIds(Object.keys(channel.presenceState()).filter(Boolean));
      });
    withRealtimeAuth(supabase, () => {
      if (disposed) return;
      channel.subscribe((s) => {
        if (disposed) return;
        if (s === "SUBSCRIBED") {
          setStatus("subscribed");
          if (presenceKey) void channel.track({ online_at: new Date().toISOString() });
          if (retryTimer !== null) window.clearTimeout(retryTimer);
          retryTimer = null;
          if (droppedRef.current) {
            droppedRef.current = false;
            handlersRef.current.onReconnect?.();
          }
          return;
        }
        droppedRef.current = true;
        setStatus(s === "CLOSED" ? "closed" : "error");
        if (retryTimer !== null) return;
        const delay = Math.min(30_000, 1000 * 2 ** Math.min(attempt, 5));
        retryTimer = window.setTimeout(() => {
          disposed = true;
          // supabase.channel() hands back the old channel until it is removed.
          void supabase.removeChannel(channel).finally(() => setAttempt((a) => a + 1));
        }, delay);
      });
    });

    return () => {
      disposed = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      auth.subscription.unsubscribe();
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [roomId, presenceKey, enabled, attempt]);

  // Fire-and-forget; dropped while the channel isn't subscribed yet.
  const broadcast = useCallback((event: RoomBroadcastEvent, payload: Record<string, unknown>) => {
    const channel = channelRef.current;
    if (!channel) return;
    void channel.send({ type: "broadcast", event, payload });
  }, []);

  return { status, onlineUserIds, broadcast };
}

// --- Private 1:1 chat (SPEC §5.1) -------------------------------------------

type DirectMessageRow = Record<string, unknown> & { id: string; conversation_id: string };

// 'dm:{conversationId}' (TECHNICAL_SPEC §5): new messages via postgres_changes
// (RLS: participants only), and soft_delete_direct_message's broadcast — the
// other side's RLS hides a deleted row, so no UPDATE ever reaches them.
export function useConversationChannel(
  conversationId: string,
  handlers: {
    onMessageInsert?: (row: DirectMessageRow) => void;
    onMessageUpdate?: (row: DirectMessageRow) => void;
    onMessageDeleted?: (messageId: string) => void;
    // mark_conversation_read broadcasts { user_id, last_read_at } — who read
    // and when, never content ("נקרא", Change Request 12.11.2026).
    onRead?: (userId: string, lastReadAt: string) => void;
  },
  { enabled = true }: { enabled?: boolean } = {},
) {
  const [status, setStatus] = useState<ChannelStatus>("connecting");
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    if (!enabled) return;
    const supabase = createClient();
    let disposed = false;
    const filter = `conversation_id=eq.${conversationId}`;
    const channel: RealtimeChannel = supabase.channel(`dm:${conversationId}`, {
      config: { private: true },
    });

    channel
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "direct_messages", filter },
        (payload) => handlersRef.current.onMessageInsert?.(payload.new as DirectMessageRow),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "direct_messages", filter },
        (payload) => handlersRef.current.onMessageUpdate?.(payload.new as DirectMessageRow),
      )
      .on("broadcast", { event: "message_deleted" }, ({ payload }) => {
        const id = (payload as { id?: unknown } | null)?.id;
        if (typeof id === "string") handlersRef.current.onMessageDeleted?.(id);
      })
      .on("broadcast", { event: "read" }, ({ payload }) => {
        const p = payload as { user_id?: unknown; last_read_at?: unknown } | null;
        if (typeof p?.user_id === "string" && typeof p.last_read_at === "string") {
          handlersRef.current.onRead?.(p.user_id, p.last_read_at);
        }
      });
    withRealtimeAuth(supabase, () => {
      if (disposed) return;
      channel.subscribe((s) => {
        if (s === "SUBSCRIBED") setStatus("subscribed");
        else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") setStatus("error");
        else if (s === "CLOSED") setStatus("closed");
      });
    });

    return () => {
      disposed = true;
      supabase.removeChannel(channel);
    };
  }, [conversationId, enabled]);

  return { status };
}

// --- In-site notifications ---------------------------------------------------

export type NotificationRow = Record<string, unknown> & {
  id: string;
  type: string;
  title: string;
  body: string | null;
  conversation_id: string | null;
  room_id: string | null;
  invitation_id?: string | null;
  friendship_id?: string | null;
  actor_id?: string | null;
};

// 'user:{userId}' (TECHNICAL_SPEC §5, owner only): every new notification row
// for me, live — the toast and the nav badges. RLS on notifications limits
// the stream to my own rows.
//
// Reliability (client QA 12.11.2026: "sometimes there is no indication"): a
// channel that errors, times out or closes is rebuilt with backoff (1s → 30s),
// the Realtime token follows the session's refreshes (a private channel
// otherwise drops when the JWT expires), and `onReconnect` lets the caller
// catch up on whatever arrived while it was down.
export function useUserNotifications(
  userId: string | null,
  onInsert: (row: NotificationRow) => void,
  onReconnect?: () => void,
) {
  const handlerRef = useRef(onInsert);
  const reconnectRef = useRef(onReconnect);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    handlerRef.current = onInsert;
    reconnectRef.current = onReconnect;
  });

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    let disposed = false;
    let retryTimer: number | null = null;
    const { data: auth } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "TOKEN_REFRESHED" && session) {
        void supabase.realtime.setAuth(session.access_token);
      }
    });
    const channel: RealtimeChannel = supabase.channel(`user:${userId}`, {
      config: { private: true },
    });
    channel.on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => handlerRef.current(payload.new as NotificationRow),
    );
    withRealtimeAuth(supabase, () => {
      if (disposed) return;
      channel.subscribe((status) => {
        if (disposed) return;
        if (status === "SUBSCRIBED") {
          if (attempt > 0) reconnectRef.current?.();
          return;
        }
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          if (retryTimer !== null) return;
          const delay = Math.min(30_000, 1000 * 2 ** Math.min(attempt, 5));
          retryTimer = window.setTimeout(() => setAttempt((a) => a + 1), delay);
        }
      });
    });
    return () => {
      disposed = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      auth.subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [userId, attempt]);
}
