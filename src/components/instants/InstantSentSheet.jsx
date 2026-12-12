import toast from "react-hot-toast";
import { Camera, Eye, Globe2, Trash2, Users } from "lucide-react";
import { useDeleteInstantMutation } from "@/app/api";
import { errMsg, timeAgo } from "@/lib/utils";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";

const left = (expiresAt) => {
  const ms = new Date(expiresAt) - Date.now();
  if (ms <= 0) return "expired";
  const h = Math.floor(ms / 36e5);
  return h >= 1 ? `${h}h left` : `${Math.max(1, Math.floor(ms / 6e4))}m left`;
};

/** What you've sent and who opened it. You can't replay your own instants, but you can unsend them. */
export default function InstantSentSheet({ open, onClose, mine, onNew }) {
  const [remove, { isLoading }] = useDeleteInstantMutation();

  const unsend = async (id) => {
    try { await remove(id).unwrap(); toast.success("Instant unsent"); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Instants you sent">
      {!mine.length ? (
        <p className="py-6 text-center text-sm text-muted">Nothing active right now. Instants disappear 24 hours after you send them.</p>
      ) : (
        <ul className="space-y-3">
          {mine.map((m) => {
            const names = m.viewers.map((v) => v.name.split(" ")[0]);
            const extra = m.viewCount - names.length;
            return (
              <li key={m._id} className="rounded-2xl border border-line bg-card2 p-3">
                <div className="flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent"><Camera className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{m.caption || "Photo"}</p>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      <span className="flex items-center gap-1">{m.audience === "everyone" ? <><Globe2 className="size-3" />Everyone</> : <><Users className="size-3" />Connections</>}</span>
                      <span>{timeAgo(m.createdAt)}</span><span>{left(m.expiresAt)}</span>
                    </p>
                  </div>
                  <button onClick={() => unsend(m._id)} disabled={isLoading} aria-label="Unsend instant" className="grid size-9 place-items-center rounded-full text-rose hover:bg-rose/10"><Trash2 className="size-4.5" /></button>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs">
                  <Eye className="size-3.5 text-muted" />
                  {m.viewCount === 0 ? <span className="text-muted">Not opened yet</span>
                    : <span><span className="font-semibold">Opened by {names.join(", ")}</span>{extra > 0 ? ` +${extra} more` : ""}</span>}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <Button className="mt-5 w-full" onClick={onNew}><Camera className="size-4.5" />Send another instant</Button>
    </Modal>
  );
}
