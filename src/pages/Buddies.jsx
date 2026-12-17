import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { MessageCircle, Users } from "lucide-react";
import { useGetConnectionsQuery, useRemoveConnectionMutation } from "@/app/api";
import { errMsg, timeAgo } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { Empty, PageTitle, Spinner } from "@/components/ui/States";
import UserActions from "@/components/buddy/UserActions";

export default function Buddies() {
  const { data = [], isLoading } = useGetConnectionsQuery();
  const [remove] = useRemoveConnectionMutation();

  const onRemove = async (id) => {
    try { await remove(id).unwrap(); toast.success("Buddy removed"); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <>
      <PageTitle title="Buddies" sub={data.length ? `${data.length} training partner${data.length > 1 ? "s" : ""}` : "Your training partners"} />
      {isLoading ? <Spinner /> : !data.length ? (
        <Empty icon={Users} title="No buddies yet" text="Accepted requests turn into chats here." action={{ to: "/discover", label: "Find buddies" }} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {data.map((c, i) => (
            <motion.li key={c.connectionId} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -4 }}
              className="flex items-center gap-4 rounded-3xl border border-line bg-card p-4">
              <Link to={`/u/${c.user?._id}`} className="flex min-w-0 flex-1 items-center gap-4" aria-label={`Open ${c.user?.name}'s profile and posts`}>
                <Avatar name={c.user?.name ?? "?"} seed={c.user?._id} className="size-16 text-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-bold hover:underline">{c.user?.name}</p>
                  <p className="text-sm text-muted">Buddies since {timeAgo(c.connectedAt)}</p>
                </div>
              </Link>
              <Button to={`/chat/${c.connectionId}`} size="sm"><MessageCircle className="size-4" />Chat</Button>
              <UserActions userId={c.user?._id} name={c.user?.name ?? "user"} onRemove={() => onRemove(c.connectionId)} />
            </motion.li>
          ))}
        </ul>
      )}
    </>
  );
}