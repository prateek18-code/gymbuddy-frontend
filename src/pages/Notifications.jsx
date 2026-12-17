import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  Bell,
  CheckCheck,
  Heart,
  Inbox,
  MessageCircle,
  MessageSquareText,
  UserCheck,
  UserMinus,
  UserX,
  UsersRound,
} from "lucide-react";
import {
  useGetNotificationsQuery,
  useMarkAllReadMutation,
  useMarkReadMutation,
} from "@/app/api";
import { cn, errMsg, timeAgo } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { Empty, PageTitle, Spinner } from "@/components/ui/States";

const ICONS = {
  buddy_request: [Heart, "text-accent bg-accent/15"],
  request_accepted: [UserCheck, "text-teal bg-teal/15"],
  request_rejected: [UserX, "text-muted bg-card2"],
  new_message: [MessageCircle, "text-violet bg-violet/15"],
  connection_removed: [UserMinus, "text-rose bg-rose/15"],
  message_request: [Inbox, "text-violet bg-violet/15"],
  post_comment: [MessageSquareText, "text-accent bg-accent/15"],
  group_added: [UsersRound, "text-teal bg-teal/15"],
};

const target = (n) => {
  switch (n.type) {
    case "buddy_request":
      return "/requests";
    case "request_accepted":
      return n.data?.connectionId ? `/chat/${n.data.connectionId}` : "/buddies";
    case "new_message":
      return n.data?.conversationId
        ? `/messages/${n.data.conversationId}`
        : n.data?.connectionId
          ? `/chat/${n.data.connectionId}`
          : "/messages";
    case "message_request":
      return n.data?.conversationId
        ? `/messages/${n.data.conversationId}`
        : "/messages";
    case "group_added":
      return n.data?.conversationId
        ? `/messages/${n.data.conversationId}`
        : "/messages";
    case "post_comment":
      return n.data?.postId ? `/p/${n.data.postId}` : "/posts";
    case "connection_removed":
      return "/buddies";
    default:
      return null;
  }
};

export default function Notifications() {
  const [limit, setLimit] = useState(20);
  const navigate = useNavigate();
  const { data, isLoading, isFetching } = useGetNotificationsQuery({
    page: 1,
    limit,
  });
  const [markRead] = useMarkReadMutation();
  const [markAll, { isLoading: markingAll }] = useMarkAllReadMutation();
  const list = data?.notifications ?? [];
  const hasUnread = list.some((n) => !n.isRead);

  const open = async (n) => {
    if (!n.isRead) markRead(n._id);
    const to = target(n);
    if (to) navigate(to);
  };

  return (
    <>
      <PageTitle
        title="Alerts"
        sub="Requests, replies and new messages."
        right={
          hasUnread && (
            <Button
              variant="outline"
              size="sm"
              loading={markingAll}
              onClick={() =>
                markAll()
                  .unwrap()
                  .catch((e) => toast.error(errMsg(e)))
              }
            >
              <CheckCheck className="size-4" />
              Mark all read
            </Button>
          )
        }
      />
      {isLoading ? (
        <Spinner />
      ) : !list.length ? (
        <Empty
          icon={Bell}
          title="All quiet"
          text="You'll see buddy requests and messages here the moment they arrive."
        />
      ) : (
        <>
          <ul className="space-y-2.5">
            {list.map((n, i) => {
              const [Icon, tone] = ICONS[n.type] ?? ICONS.request_rejected;
              return (
                <motion.li
                  key={n._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i, 8) * 0.03 }}
                >
                  <button
                    onClick={() => open(n)}
                    className={cn(
                      "flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition hover:bg-card2",
                      n.isRead
                        ? "border-line bg-card"
                        : "border-accent/40 bg-accent/5",
                    )}
                  >
                    {n.sender ? (
                      <Avatar
                        name={n.sender.name}
                        src={n.sender.profilePhoto}
                        seed={n.sender._id}
                        className="size-12"
                      />
                    ) : (
                      <span
                        className={cn(
                          "grid size-12 place-items-center rounded-full",
                          tone,
                        )}
                      >
                        <Icon className="size-5" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{n.title}</p>
                      <p className="truncate text-sm text-muted">{n.message}</p>
                    </div>
                    <span className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className="text-xs text-muted">
                        {timeAgo(n.createdAt)}
                      </span>
                      {!n.isRead && (
                        <span
                          className="size-2.5 rounded-full bg-accent"
                          aria-label="Unread"
                        />
                      )}
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </ul>
          {data?.pagination?.hasNextPage && (
            <div className="mt-6 text-center">
              <Button
                variant="outline"
                loading={isFetching}
                onClick={() => setLimit((l) => Math.min(l + 20, 100))}
              >
                Show more
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
