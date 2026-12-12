import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { Check, Inbox, Send, X } from "lucide-react";
import {
  useAcceptRequestMutation, useCancelRequestMutation, useGetReceivedQuery, useGetSentQuery, useRejectRequestMutation,
} from "@/app/api";
import { cn, errMsg, timeAgo } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { Empty, PageTitle, Spinner } from "@/components/ui/States";

function Row({ person, message, createdAt, children }) {
  return (
    <motion.li layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40 }}
      className="flex items-center gap-4 rounded-3xl border border-line bg-card p-4">
      <Avatar name={person?.name ?? "?"} seed={person?._id} className="size-14 text-lg" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{person?.name ?? "Unknown"}</p>
        {message ? <p className="truncate text-sm text-muted">“{message}”</p> : <p className="text-sm text-muted">{timeAgo(createdAt)}</p>}
      </div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </motion.li>
  );
}

export default function Requests() {
  const [tab, setTab] = useState("received");
  const navigate = useNavigate();
  const received = useGetReceivedQuery();
  const sent = useGetSentQuery();
  const [accept, { isLoading: accepting }] = useAcceptRequestMutation();
  const [reject] = useRejectRequestMutation();
  const [cancel] = useCancelRequestMutation();

  const onAccept = async (r) => {
    try {
      const res = await accept(r._id).unwrap();
      const connectionId = res.data.connection._id;
      toast((t) => (
        <span className="flex items-center gap-3">You and {r.sender.name.split(" ")[0]} are buddies
          <button className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-ink" onClick={() => { toast.dismiss(t.id); navigate(`/chat/${connectionId}`); }}>Say hi</button>
        </span>
      ), { icon: "💪", duration: 6000 });
    } catch (e) { toast.error(errMsg(e)); }
  };
  const run = (fn, ok) => async (id) => { try { await fn(id).unwrap(); toast.success(ok); } catch (e) { toast.error(errMsg(e)); } };

  const list = tab === "received" ? received : sent;
  const items = list.data ?? [];

  return (
    <>
      <PageTitle title="Requests" sub="People who want to train with you, and the ones you've asked." />
      <div className="mb-6 inline-flex rounded-full border border-line bg-card p-1" role="tablist">
        {[["received", "Received", received.data?.length], ["sent", "Sent", sent.data?.length]].map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={cn("rounded-full px-5 py-2 text-sm font-semibold transition", tab === k ? "bg-accent text-accent-ink" : "text-muted hover:text-fg")}>
            {label}{n ? ` (${n})` : ""}
          </button>
        ))}
      </div>

      {list.isLoading ? <Spinner /> : !items.length ? (
        <Empty icon={tab === "received" ? Inbox : Send} title={tab === "received" ? "No requests yet" : "Nothing pending"}
          text={tab === "received" ? "When someone swipes right on you, they show up here." : "Swipe right on someone in Discover to send a request."}
          action={{ to: "/discover", label: "Go to Discover" }} />
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {items.map((r) => tab === "received" ? (
              <Row key={r._id} person={r.sender} message={r.message} createdAt={r.createdAt}>
                <Button size="sm" variant="outline" onClick={() => run(reject, "Request declined")(r._id)} aria-label="Decline"><X className="size-4" />Decline</Button>
                <Button size="sm" loading={accepting} onClick={() => onAccept(r)}><Check className="size-4" />Accept</Button>
              </Row>
            ) : (
              <Row key={r._id} person={r.receiver} message={r.message} createdAt={r.createdAt}>
                <Button size="sm" variant="outline" onClick={() => run(cancel, "Request cancelled")(r._id)}>Cancel</Button>
              </Row>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </>
  );
}
