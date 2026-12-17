import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { ArrowLeft, Info, Lock, SendHorizontal, Smile, Users } from "lucide-react";
import { useGetConversationQuery, useLazyGetConversationMessagesQuery, useAcceptMessageRequestMutation, useDeclineMessageRequestMutation } from "@/app/apiExtra";
import { useBlockUserMutation, useRemoveConnectionMutation } from "@/app/api";
import { emitAck, socket } from "@/lib/socket";
import { cn, errMsg } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { Spinner } from "@/components/ui/States";
import UserActions from "@/components/buddy/UserActions";
import UpgradeCard from "@/components/ui/UpgradeCard";
import useEntitlements from "@/lib/useEntitlements";
import MessageBubble from "@/components/chat/MessageBubble";
import ChatPicker from "@/components/chat/ChatPicker";
import GroupInfoModal from "@/components/chat/GroupInfoModal";

// history gives plain ids, live events give plain ids too, but be safe with populated objects
const idOf = (x) => (x && typeof x === "object" ? x._id : x);
const PAGE = 30;

function ChatRoom() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const me = useSelector((s) => s.auth.user?.id);
  const { data: conv, isError, error } = useGetConversationQuery(conversationId);
  const [fetchMessages] = useLazyGetConversationMessagesQuery();
  const [removeConnection] = useRemoveConnectionMutation();
  const [accept, { isLoading: accepting }] = useAcceptMessageRequestMutation();
  const [decline, { isLoading: declining }] = useDeclineMessageRequestMutation();
  const [blockUser] = useBlockUserMutation();

  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [joined, setJoined] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [picker, setPicker] = useState(false);
  const [info, setInfo] = useState(false);
  const listRef = useRef(null);
  const stick = useRef(true); // keep pinned to bottom unless the user scrolled up
  const prevHeight = useRef(0);

  const isGroup = conv?.type === "group";
  const other = conv?.user;
  const canSend = conv ? conv.canSend !== false : true;

  const upsert = useCallback((msg) => {
    setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
  }, []);

  // history (page 1) – reset whenever we switch conversations
  useEffect(() => {
    let alive = true;
    setMessages([]); setPage(1); setLoading(true); setPicker(false); stick.current = true;
    fetchMessages({ conversationId, page: 1, limit: PAGE }).then((res) => {
      if (!alive) return;
      if (res.data) { setMessages(res.data.messages); setHasMore(res.data.pagination.hasMore); }
      else toast.error(errMsg(res.error, "Could not load messages"));
      setLoading(false);
    });
    return () => { alive = false; };
  }, [conversationId, fetchMessages]);

  // socket room + live events
  useEffect(() => {
    let alive = true;
    setJoined(false);
    const join = async () => {
      try {
        await emitAck("join_chat", { conversationId });
        if (!alive) return;
        setJoined(true);
        emitAck("mark_messages_read", { conversationId }).catch(() => {});
      } catch (e) { if (alive) { setJoined(false); toast.error(e.message); } }
    };
    if (socket.connected) join();
    socket.on("connect", join); // also re-joins after a reconnect

    const onReceive = (m) => {
      if (String(m.conversationId) !== conversationId) return;
      upsert(m);
      if (idOf(m.sender) !== me) {
        // tell the sender it arrived, and (since the chat is open) that it was read
        emitAck("ack_message_delivered", { messageId: m._id, conversationId }).catch(() => {});
        emitAck("mark_messages_read", { conversationId }).catch(() => {});
      }
    };
    const onStatus = ({ messageId, status }) =>
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, status } : m)));
    const onRead = ({ conversationId: cid, readBy }) => {
      if (String(cid) !== conversationId || readBy === me) return;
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
  }, [conversationId, me, upsert]);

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
    const res = await fetchMessages({ conversationId, page: next, limit: PAGE });
    if (res.data) {
      prevHeight.current = listRef.current.scrollHeight;
      stick.current = false;
      setMessages((prev) => [...res.data.messages.filter((m) => !prev.some((p) => p._id === m._id)), ...prev]);
      setPage(next); setHasMore(res.data.pagination.hasMore);
    } else toast.error(errMsg(res.error));
  };

  // one place that sends anything: { kind, content, attachment }
  const sendPayload = async (payload) => {
    if (sending) return false;
    setSending(true);
    try {
      const res = await emitAck("send_message", { conversationId, ...payload });
      stick.current = true;
      if (res.data) upsert(res.data);
      return true;
    } catch (err) { toast.error(err.message); return false; }
    finally { setSending(false); }
  };

  const send = async (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    if (await sendPayload({ kind: "text", content })) { setText(""); setPicker(false); }
  };

  const sendSticker = (emoji) => { setPicker(false); sendPayload({ kind: "sticker", content: emoji }); };
  const sendGif = (g) => {
    setPicker(false);
    sendPayload({ kind: "gif", attachment: { url: g.url, previewUrl: g.previewUrl, title: g.title, width: g.width, height: g.height } });
  };

  const onKey = (e) => { if (e.key === "Enter" && !e.shiftKey) send(e); };

  const doAccept = () => accept(conversationId).unwrap().then(() => toast.success("Request accepted")).catch((e) => toast.error(errMsg(e)));
  const doDecline = () => decline(conversationId).unwrap().then(() => { toast("Request declined"); navigate("/messages", { replace: true }); }).catch((e) => toast.error(errMsg(e)));
  const doBlock = () => blockUser(other._id).unwrap().then(() => navigate("/messages", { replace: true })).catch((e) => toast.error(errMsg(e)));

  if (isError) {
    return (
      <div className="grid place-items-center py-24 text-center">
        <p className="display-tight text-xl font-bold">This chat isn't available</p>
        <p className="mt-1 text-sm text-muted">{errMsg(error, "The conversation may have been removed.")}</p>
        <Link to="/messages" className="mt-5 font-semibold text-accent hover:underline">Back to messages</Link>
      </div>
    );
  }

  const title = conv?.name ?? "Loading…";

  return (
    <div className="flex h-[calc(100svh-9.5rem)] flex-col overflow-hidden rounded-3xl border border-line bg-card lg:h-[calc(100svh-3rem)]">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Link to="/messages" aria-label="Back" className="grid size-9 place-items-center rounded-full hover:bg-card2 lg:hidden"><ArrowLeft className="size-5" /></Link>
        {isGroup
          ? <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/15 text-accent"><Users className="size-5" /></span>
          : <Avatar name={other?.name ?? "…"} src={other?.profilePhoto} seed={other?._id} />}
        <div className="min-w-0 flex-1">
          {!isGroup && other?._id
            ? <Link to={`/u/${other._id}`} className="block truncate font-bold hover:underline">{title}</Link>
            : <p className="truncate font-bold">{title}</p>}
          <p className="text-xs text-muted">
            {isGroup ? `${conv?.memberCount ?? ""} members` : conv?.isOutgoingRequest ? "Message request" : joined ? "Connected" : "Connecting…"}
          </p>
        </div>
        {isGroup && (
          <button onClick={() => setInfo(true)} aria-label="Group info" className="grid size-9 place-items-center rounded-full hover:bg-card2"><Info className="size-5" /></button>
        )}
        {!isGroup && other && (
          <UserActions userId={other._id} name={other.name}
            onBlocked={() => navigate("/messages", { replace: true })}
            onRemove={conv?.connectionId ? async () => { try { await removeConnection(conv.connectionId).unwrap(); navigate("/messages", { replace: true }); } catch (e) { toast.error(errMsg(e)); } } : undefined} />
        )}
      </header>

      <div ref={listRef} onScroll={onScroll} data-lenis-prevent className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {hasMore && <div className="text-center"><button onClick={loadOlder} className="rounded-full border border-line px-4 py-1.5 text-xs font-semibold hover:bg-card2">Load earlier messages</button></div>}
        {loading ? <Spinner /> : !messages.length ? (
          <p className="py-16 text-center text-sm text-muted">
            {isGroup ? "Say hi to the group." : `Say hi to ${other?.name?.split(" ")[0] ?? "your buddy"} and pick a time to train.`}
          </p>
        ) : messages.map((m) => <MessageBubble key={m._id} m={m} mine={idOf(m.sender) === me} group={isGroup} />)}
      </div>

      {/* message request (Instagram style): the receiver decides */}
      {conv?.isIncomingRequest && (
        <div className="space-y-3 border-t border-line bg-accent/5 p-4 text-center">
          <p className="text-sm"><span className="font-bold">{other?.name}</span> is not your buddy yet and sent you a message. Accept to reply.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button size="sm" loading={accepting} onClick={doAccept}>Accept</Button>
            <Button size="sm" variant="outline" loading={declining} onClick={doDecline}>Decline</Button>
            <Button size="sm" variant="danger" onClick={doBlock}>Block</Button>
          </div>
        </div>
      )}

      {!canSend && !conv?.isIncomingRequest ? (
        <p className="flex items-center justify-center gap-2 border-t border-line p-4 text-center text-sm text-muted">
          <Lock className="size-4 shrink-0" />{conv?.sendBlockedReason ?? "You cannot send messages here."}
        </p>
      ) : canSend && (
        <>
          {picker && <ChatPicker onEmoji={(e) => setText((t) => t + e)} onSticker={sendSticker} onGif={sendGif} />}
          <form onSubmit={send} className="flex items-end gap-2 border-t border-line p-3">
            <button type="button" onClick={() => setPicker((p) => !p)} aria-label="Emoji, stickers and GIFs" aria-pressed={picker}
              className={cn("grid size-11 shrink-0 place-items-center rounded-full transition hover:bg-card2", picker ? "bg-card2 text-accent" : "text-muted")}><Smile className="size-6" /></button>
            <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} rows={1} maxLength={2000} aria-label="Message"
              placeholder={conv?.isOutgoingRequest ? "Write your first message" : "Write a message"}
              className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-bg px-4 py-3 text-sm outline-none focus:border-accent" />
            <button type="submit" disabled={!text.trim() || sending || !joined} aria-label="Send"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-ink transition disabled:opacity-40"><SendHorizontal className="size-5" /></button>
          </form>
        </>
      )}

      {isGroup && conv && <GroupInfoModal open={info} onClose={() => setInfo(false)} conv={conv} onLeft={() => navigate("/messages", { replace: true })} />}
    </div>
  );
}

// Chat can be put behind a subscription later: the backend sets entitlements.chat (see /auth/me).
export default function Chat() {
  const { chat } = useEntitlements();
  return chat ? <ChatRoom /> : <UpgradeCard feature="chat" />;
}