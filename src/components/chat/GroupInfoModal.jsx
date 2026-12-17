import { useState } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { Crown, LogOut, UserMinus } from "lucide-react";
import { useGetConnectionsQuery } from "@/app/api";
import { useAddGroupMembersMutation, useLeaveGroupMutation, useRemoveGroupMemberMutation, useRenameGroupMutation } from "@/app/apiExtra";
import { cn, errMsg } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { inputCls } from "@/components/ui/Field";

/** Group details: members, rename, add / remove people (admins) and leave. */
export default function GroupInfoModal({ open, onClose, conv, onLeft }) {
  const me = useSelector((s) => s.auth.user?.id);
  const { data: buddies = [] } = useGetConnectionsQuery(undefined, { skip: !open });
  const [rename, { isLoading: renaming }] = useRenameGroupMutation();
  const [addMembers, { isLoading: adding }] = useAddGroupMembersMutation();
  const [removeMember] = useRemoveGroupMemberMutation();
  const [leave, { isLoading: leaving }] = useLeaveGroupMutation();
  const [name, setName] = useState(conv.name);
  const [picked, setPicked] = useState([]);

  const members = conv.members ?? [];
  const inGroup = new Set(members.map((m) => String(m._id)));
  const addable = buddies.filter((b) => b.user && !inGroup.has(String(b.user._id)));

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const doRename = async () => {
    const value = name.trim();
    if (!value || value === conv.name) return;
    try { await rename({ id: conv._id, name: value }).unwrap(); toast.success("Group renamed"); }
    catch (e) { toast.error(errMsg(e)); }
  };

  const doAdd = async () => {
    try { await addMembers({ id: conv._id, memberIds: picked }).unwrap(); setPicked([]); toast.success("Added to the group"); }
    catch (e) { toast.error(errMsg(e)); }
  };

  const doRemove = async (m) => {
    try { await removeMember({ id: conv._id, userId: m._id }).unwrap(); toast.success(`${m.name} removed`); }
    catch (e) { toast.error(errMsg(e)); }
  };

  const doLeave = async () => {
    try { await leave(conv._id).unwrap(); onClose(); onLeft(); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Group info">
      <div className="space-y-6">
        {conv.isAdmin ? (
          <div className="flex gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-label="Group name" className={inputCls} />
            <Button size="sm" className="shrink-0" loading={renaming} disabled={!name.trim() || name.trim() === conv.name} onClick={doRename}>Save</Button>
          </div>
        ) : <p className="display-tight text-lg font-bold">{conv.name}</p>}

        <section>
          <h4 className="mb-2 text-sm font-bold">{members.length} members</h4>
          <ul className="space-y-1">
            {members.map((m) => (
              <li key={m._id} className="flex items-center gap-3 rounded-2xl p-2">
                <Avatar name={m.name} src={m.profilePhoto} seed={m._id} className="size-10" />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{String(m._id) === String(me) ? "You" : m.name}</span>
                {m.isAdmin && <span className="flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-bold text-accent"><Crown className="size-3" />Admin</span>}
                {conv.isAdmin && String(m._id) !== String(me) && (
                  <button onClick={() => doRemove(m)} aria-label={`Remove ${m.name}`} className="grid size-8 place-items-center rounded-full text-muted hover:bg-rose/10 hover:text-rose"><UserMinus className="size-4" /></button>
                )}
              </li>
            ))}
          </ul>
        </section>

        {conv.isAdmin && (
          <section>
            <h4 className="mb-2 text-sm font-bold">Add buddies</h4>
            {!addable.length ? <p className="text-sm text-muted">All your buddies are already here.</p> : (
              <>
                <ul className="max-h-48 space-y-1 overflow-y-auto" data-lenis-prevent>
                  {addable.map((b) => (
                    <li key={b.user._id}>
                      <button type="button" onClick={() => toggle(b.user._id)} aria-pressed={picked.includes(b.user._id)}
                        className={cn("flex w-full items-center gap-3 rounded-2xl p-2 text-left transition", picked.includes(b.user._id) ? "bg-accent/10" : "hover:bg-card2")}>
                        <Avatar name={b.user.name} seed={b.user._id} className="size-9" />
                        <span className="flex-1 truncate text-sm font-semibold">{b.user.name}</span>
                        <span className={cn("grid size-5 place-items-center rounded-full border text-[11px]", picked.includes(b.user._id) ? "border-accent bg-accent text-accent-ink" : "border-line")}>{picked.includes(b.user._id) ? "✓" : ""}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <Button size="sm" className="mt-3" disabled={!picked.length} loading={adding} onClick={doAdd}>Add {picked.length || ""}</Button>
              </>
            )}
          </section>
        )}

        <Button variant="danger" size="sm" loading={leaving} onClick={doLeave}><LogOut className="size-4" />Leave group</Button>
      </div>
    </Modal>
  );
}