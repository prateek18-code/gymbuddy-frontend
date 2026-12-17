import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Inbox, MessageCircle, Users, UsersRound } from "lucide-react";
import { useGetConversationsQuery, useGetInboxSummaryQuery } from "@/app/apiExtra";
import { cn, errMsg, timeAgo } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { Empty, PageTitle, Spinner } from "@/components/ui/States";
import NewGroupModal from "@/components/chat/NewGroupModal";
import useEntitlements from "@/lib/useEntitlements";
import UpgradeCard from "@/components/ui/UpgradeCard";

function Row({ c, i }) {
  const last = c.lastMessage;
  const preview = !last ? "No messages yet"
    : last.kind === "gif" ? "GIF"
    : last.kind === "post" ? "Shared a post"
    : last.text;

  return (
    <motion.li initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
      <Link to={`/messages/${c._id}`} className="flex items-center gap-4 rounded-3xl border border-line bg-card p-3.5 transition hover:bg-card2">
        {c.type === "group"
          ? <span className="grid size-14 shrink-0 place-items-center rounded-full bg-accent/15 text-accent"><UsersRound className="size-6" /></span>
          : <Avatar name={c.name} src={c.photo} seed={c.user?._id} className="size-14 text-lg" />}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate font-bold">{c.name}</p>
            {last && <span className="shrink-0 text-xs text-muted">{timeAgo(last.at)}</span>}
          </div>
          <p className={cn("truncate text-sm", c.unreadCount ? "font-semibold text-fg" : "text-muted")}>
            {c.isOutgoingRequest && <span className="mr-1 rounded-full bg-card2 px-1.5 py-0.5 text-[10px] font-bold">Request sent</span>}
            {last?.mine && "You: "}{preview}
          </p>
        </div>
        {c.unreadCount > 0 && (
          <span className="grid min-w-6 place-items-center rounded-full bg-accent px-1.5 text-xs font-bold leading-6 text-accent-ink">{c.unreadCount > 9 ? "9+" : c.unreadCount}</span>
        )}
      </Link>
    </motion.li>
  );
}

function ConversationList({ folder }) {
  const { data = [], isLoading, isError, error } = useGetConversationsQuery({ folder }, { refetchOnMountOrArgChange: true });

  if (isLoading) return <Spinner />;
  if (isError) return <Empty icon={MessageCircle} title="Couldn't load messages" text={errMsg(error)} />;

  if (!data.length) {
    return folder === "requests" ? (
      <Empty icon={Inbox} title="No message requests" text="When someone who is not your buddy sends you a message, it shows up here first." />
    ) : (
      <Empty icon={MessageCircle} title="No chats yet" text="Open a buddy's profile or the Buddies tab to start a conversation, or create a group." action={{ to: "/buddies", label: "Go to Buddies" }} />
    );
  }

  return <ul className="space-y-2.5">{data.map((c, i) => <Row key={c._id} c={c} i={i} />)}</ul>;
}

export default function Messages() {
  const { chat } = useEntitlements();
  const [tab, setTab] = useState("inbox");
  const [group, setGroup] = useState(false);
  const { data: summary } = useGetInboxSummaryQuery();

  if (!chat) return <UpgradeCard feature="chat" />;

  return (
    <>
      <PageTitle title="Messages" sub="Buddies, groups and message requests."
        right={<Button size="sm" variant="outline" onClick={() => setGroup(true)}><Users className="size-4" />New group</Button>} />

      <div className="mb-5 inline-flex rounded-full border border-line bg-card p-1" role="tablist">
        {[["inbox", "Chats"], ["requests", "Requests"]].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={cn("flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition", tab === id ? "bg-accent text-accent-ink" : "text-muted hover:text-fg")}>
            {label}
            {id === "requests" && summary?.requests > 0 && (
              <span className={cn("grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold leading-5", tab === id ? "bg-accent-ink/20" : "bg-accent text-accent-ink")}>{summary.requests}</span>
            )}
          </button>
        ))}
      </div>

      <ConversationList folder={tab} />

      <NewGroupModal open={group} onClose={() => setGroup(false)} />
    </>
  );
}