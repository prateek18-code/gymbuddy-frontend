import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useGetConnectionsQuery } from "@/app/api";
import { useCreateGroupMutation } from "@/app/apiExtra";
import { cn, errMsg } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { inputCls } from "@/components/ui/Field";

const MAX_MEMBERS = 19; // plus you = 20

/** Pick a name and some of your buddies to start a group chat. */
export default function NewGroupModal({ open, onClose }) {
  const navigate = useNavigate();
  const { data: buddies = [], isLoading } = useGetConnectionsQuery(undefined, { skip: !open });
  const [createGroup, { isLoading: creating }] = useCreateGroupMutation();
  const [name, setName] = useState("");
  const [picked, setPicked] = useState([]);

  const toggle = (id) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX_MEMBERS ? p : [...p, id]));

  const reset = () => { setName(""); setPicked([]); };

  const create = async () => {
    try {
      const group = await createGroup({ name: name.trim(), memberIds: picked }).unwrap();
      toast.success("Group created");
      reset(); onClose();
      navigate(`/messages/${group._id}`);
    } catch (e) { toast.error(errMsg(e, "Could not create the group")); }
  };

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title="New group">
      <div className="space-y-4">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Group name (e.g. Morning Lifters)" aria-label="Group name" className={inputCls} />

        <div>
          <p className="mb-2 text-sm font-semibold">Add buddies <span className="font-normal text-muted">({picked.length} selected)</span></p>
          {isLoading ? <p className="text-sm text-muted">Loading…</p> : !buddies.length ? (
            <p className="rounded-2xl border border-dashed border-line p-4 text-center text-sm text-muted">You need buddies first. Groups can only include people you are connected with.</p>
          ) : (
            <ul className="max-h-64 space-y-1 overflow-y-auto" data-lenis-prevent>
              {buddies.map((b) => b.user && (
                <li key={b.connectionId}>
                  <button type="button" onClick={() => toggle(b.user._id)} aria-pressed={picked.includes(b.user._id)}
                    className={cn("flex w-full items-center gap-3 rounded-2xl p-2 text-left transition", picked.includes(b.user._id) ? "bg-accent/10" : "hover:bg-card2")}>
                    <Avatar name={b.user.name} seed={b.user._id} className="size-10" />
                    <span className="flex-1 truncate text-sm font-semibold">{b.user.name}</span>
                    <span className={cn("grid size-5 place-items-center rounded-full border text-[11px]", picked.includes(b.user._id) ? "border-accent bg-accent text-accent-ink" : "border-line")}>{picked.includes(b.user._id) ? "✓" : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => { reset(); onClose(); }}>Cancel</Button>
          <Button loading={creating} disabled={!name.trim() || !picked.length} onClick={create}>Create group</Button>
        </div>
      </div>
    </Modal>
  );
}