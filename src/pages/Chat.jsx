import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { ArrowLeft, Check, CheckCheck, SendHorizontal } from "lucide-react";
import { useGetConnectionQuery, useLazyGetMessagesQuery, useRemoveConnectionMutation } from "@/app/api";
import { emitAck, socket } from "@/lib/socket";
import { cn, errMsg, formatTime } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import { Spinner } from "@/components/ui/States";
import UserActions from "@/components/buddy/UserActions";
import UpgradeCard from "@/components/ui/UpgradeCard";
import useEntitlements from "@/lib/useEntitlements";

// history gives populated {_id,name}; socket gives plain ids
const idOf = (x) => (x && typeof x === "object" ? x._id : x);
const PAGE = 30;

const Ticks = ({ status }) =>
  status === "sent" ? <Check className="size-3.5 opacity-70" />
    : <CheckCheck className={cn("size-3.5", status === "read" ? "text-teal" : "opacity-70")} />;

function ChatRoom() {
  const { connectionId } = useParams();
  const navigate = useNavigate();
  const me = useSelector((s) => s.auth.user?.id);
  const { data: conn, isError, error } = useGetConnectionQuery(connectionId);
  const [fetchMessages] = useLazyGetMessagesQuery();
  const [removeConnection] = useRemoveConnectionMutation();

  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [joined, setJoined] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);
  const stick = useRef(true); // keep pinned to bottom unless the user scrolled up
  const prevHeight = useRef(0);

  const other = conn?.user;

  const upsert = useCallback((msg) => {
    setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
  }, []);

  // history (page 1) – reset whenever we switch conversations
  useEffect(() => {
    let alive = true;
    setMessages([]); setPage(1); setLoading(true); stick.current = true;
    fetchMessages({ connectionId, page: 1, limit: PAGE }).then((res) => {
      if (!alive) return;
      if (res.data) { setMessages(res.data.messages); setHasMore(res.data.pagination.hasMore); }
      else toast.error(errMsg(res.error, "Could not load messages"));
      setLoading(false);
    });
    return () => { alive = false; };
  }, [connectionId, fetchMessages]);

  // socket room + live events
  useEffect(() => {
    let alive = true;
    const join = async () => {
      try {
        await emitAck("join_chat", { connectionId });
        if (!alive) return;
        setJoined(true);
        emitAck("mark_messages_read", { connectionId }).catch(() => {});
      } catch (e) { if (alive) { setJoined(false); toast.error(e.message); } }
    };
    if (socket.connected) join();
    socket.on("connect", join); // also re-joins after a reconnect

    const onReceive = (m) => {
      if (String(m.connectionId) !== connectionId) return;
      upsert({ ...m, sender: idOf(m.sender), receiver: idOf(m.receiver) });
      if (idOf(m.receiver) === me) {
        // tell the sender it arrived, and (since the chat is open) that it was read
        emitAck("ack_message_delivered", { messageId: m._id, connectionId }).catch(() => {});
        emitAck("mark_messages_read", { connectionId }).catch(() => {});
      }
    };
    const onStatus = ({ messageId, status }) =>
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, status } : m)));
    const onRead = ({ connectionId: cid, readBy }) => {
      if (String(cid) !== connectionId || readBy === me) return;
      setMessages((prev) => prev.map((m) => (idOf(m.sender) === me ? { ...m, status: "read" } : m)));
    };

    socket.on("receive_message", onReceive);
    socket.on("message_status", onStatus);
    socket.on("messages_read", onRead);
    return () => {
      alive = false;
      socket.off("connect", join);
      socket.off("receive_message", onReceive);
      socket.off("message_status", onStatus);
      socket.off("messages_read", onRead);
    };
  }, [connectionId, me, upsert]);

  // scrolling behaviour
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (prevHeight.current) { el.scrollTop = el.scrollHeight - prevHeight.current; prevHeight.current = 0; } // after prepend
    else if (stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const onScroll = (e) => {
    const el = e.currentTarget;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  };

  const loadOlder = async () => {
    const next = page + 1;
    const res = await fetchMessages({ connectionId, page: next, limit: PAGE });
    if (res.data) {
      prevHeight.current = listRef.current.scrollHeight;
      stick.current = false;
      setMessages((prev) => [...res.data.messages.filter((m) => !prev.some((p) => p._id === m._id)), ...prev]);
      setPage(next); setHasMore(res.data.pagination.hasMore);
    } else toast.error(errMsg(res.error));
  };

  const send = async (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      const res = await emitAck("send_message", { connectionId, content });
      stick.current = true;
      if (res.data) upsert({ ...res.data, sender: idOf(res.data.sender), receiver: idOf(res.data.receiver) });
      setText("");
    } catch (err) { toast.error(err.message); }
    finally { setSending(false); }
  };

  const onKey = (e) => { if (e.key === "Enter" && !e.shiftKey) send(e); };

  if (isError) {
    return (
      <div className="grid place-items-center py-24 text-center">
        <p className="display-tight text-xl font-bold">This chat isn't available</p>
        <p className="mt-1 text-sm text-muted">{errMsg(error, "The connection may have been removed.")}</p>
        <Link to="/buddies" className="mt-5 font-semibold text-accent hover:underline">Back to buddies</Link>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100svh-9.5rem)] flex-col overflow-hidden rounded-3xl border border-line bg-card lg:h-[calc(100svh-3rem)]">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Link to="/buddies" aria-label="Back" className="grid size-9 place-items-center rounded-full hover:bg-card2 lg:hidden"><ArrowLeft className="size-5" /></Link>
        <Avatar name={other?.name ?? "…"} seed={other?._id} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{other?.name ?? "Loading…"}</p>
          <p className="text-xs text-muted">{joined ? "Connected" : "Connecting…"}</p>
        </div>
        {other && (
          <UserActions userId={other._id} name={other.name}
            onBlocked={() => navigate("/buddies", { replace: true })}
            onRemove={async () => { try { await removeConnection(connectionId).unwrap(); navigate("/buddies", { replace: true }); } catch (e) { toast.error(errMsg(e)); } }} />
        )}
      </header>

      <div ref={listRef} onScroll={onScroll} data-lenis-prevent className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {hasMore && <div className="text-center"><button onClick={loadOlder} className="rounded-full border border-line px-4 py-1.5 text-xs font-semibold hover:bg-card2">Load earlier messages</button></div>}
        {loading ? <Spinner /> : !messages.length ? (
          <p className="py-16 text-center text-sm text-muted">Say hi to {other?.name?.split(" ")[0] ?? "your buddy"} and pick a time to train.</p>
        ) : messages.map((m) => {
          const mine = idOf(m.sender) === me;
          return (
            <div key={m._id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[78%] rounded-2xl px-4 py-2.5 text-sm", mine ? "rounded-br-md bg-accent text-accent-ink" : "rounded-bl-md bg-card2")}>
                <p className="whitespace-pre-wrap break-words">{m.content}</p>
                <p className={cn("mt-1 flex items-center justify-end gap-1 text-[10px]", mine ? "opacity-75" : "text-muted")}>
                  {formatTime(m.createdAt)}{mine && <Ticks status={m.status} />}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={send} className="flex items-end gap-2 border-t border-line p-3">
        <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} rows={1} maxLength={2000} aria-label="Message"
          placeholder="Write a message" className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-bg px-4 py-3 text-sm outline-none focus:border-accent" />
        <button type="submit" disabled={!text.trim() || sending || !joined} aria-label="Send"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-ink transition disabled:opacity-40"><SendHorizontal className="size-5" /></button>
      </form>
    </div>
  );
}

// Chat can be put behind a subscription later: the backend sets entitlements.chat (see /auth/me).
export default function Chat() {
  const { chat } = useEntitlements();
  return chat ? <ChatRoom /> : <UpgradeCard feature="chat" />;
}
