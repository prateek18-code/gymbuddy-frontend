import { useState } from "react";
import toast from "react-hot-toast";
import { Check, UsersRound } from "lucide-react";
import { useGetConnectionsQuery } from "@/app/api";
import { useGetConversationsQuery, useOpenDirectConversationMutation } from "@/app/apiExtra";
import { emitAck, socket } from "@/lib/socket";
import { cn, errMsg } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { inputCls } from "@/components/ui/Field";

/** Send a post to buddies or groups as a card in chat. */
export default function SharePostModal({ post, open, onClose }) {
  const { data: chats = [] } = useGetConversationsQuery({ folder: "inbox" }, { skip: !open });
  const { data: buddies = [] } = useGetConnectionsQuery(undefined, { skip: !open });
  const [openDirect] = useOpenDirectConversationMutation();
  const [picked, setPicked] = useState([]); // [{ key, conversationId? , userId? }]
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  // every chat you can write in, plus buddies you have not messaged yet
  const sendable = chats.filter((c) => !c.isIncomingRequest && !c.isOutgoingRequest);
  const chatUserIds = new Set(sendable.filter((c) => c.type === "direct").map((c) => String(c.user?._id)));
  const targets = [
    ...sendable.map((c) => ({ key: `c:${c._id}`, conversationId: c._id, name: c.name, photo: c.photo, seed: c.user?._id, group: c.type === "group" })),
    ...buddies.filter((b) => b.user && !chatUserIds.has(String(b.user._id)))
      .map((b) => ({ key: `u:${b.user._id}`, userId: b.user._id, name: b.user.name, seed: b.user._id })),
  ];

  const toggle = (t) => setPicked((p) => (p.some((x) => x.key === t.key) ? p.filter((x) => x.key !== t.key) : [...p, t]));
  const close = () => { setPicked([]); setNote(""); onClose(); };

  const send = async () => {
    if (!socket.connected) return toast.error("Chat is reconnecting. Try again in a moment.");
    setSending(true);
    let done = 0;
    try {
      for (const t of picked) {
        let conversationId = t.conversationId;
        if (!conversationId) conversationId = (await openDirect(t.userId).unwrap())._id;
        await emitAck("join_chat", { conversationId });
        await emitAck("send_message", { conversationId, kind: "post", content: note.trim(), attachment: { postId: post._id } });
        done += 1;
      }
      toast.success(done === 1 ? "Post sent" : `Post sent to ${done} chats`);
      close();
    } catch (e) {
      toast.error(errMsg(e, e.message || "Could not send the post"));
    } finally { setSending(false); }
  };

  return (
    <Modal open={open} onClose={close} title="Send post">
      <div className="space-y-4">
        {!targets.length ? (
          <p className="rounded-2xl border border-dashed border-line p-5 text-center text-sm text-muted">Connect with buddies first, then you can send them posts.</p>
        ) : (
          <ul className="max-h-64 space-y-1 overflow-y-auto" data-lenis-prevent>
            {targets.map((t) => {
              const on = picked.some((x) => x.key === t.key);
              return (
                <li key={t.key}>
                  <button type="button" onClick={() => toggle(t)} aria-pressed={on}
                    className={cn("flex w-full items-center gap-3 rounded-2xl p-2 text-left transition", on ? "bg-accent/10" : "hover:bg-card2")}>
                    {t.group
                      ? <span className="grid size-10 place-items-center rounded-full bg-accent/15 text-accent"><UsersRound className="size-5" /></span>
                      : <Avatar name={t.name} src={t.photo} seed={t.seed} className="size-10" />}
                    <span className="flex-1 truncate text-sm font-semibold">{t.name}</span>
                    <span className={cn("grid size-5 place-items-center rounded-full border", on ? "border-accent bg-accent text-accent-ink" : "border-line")}>{on && <Check className="size-3" />}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Add a message (optional)" aria-label="Message" className={inputCls} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>Cancel</Button>
          <Button loading={sending} disabled={!picked.length} onClick={send}>Send{picked.length > 1 ? ` (${picked.length})` : ""}</Button>
        </div>
      </div>
    </Modal>
  );
}