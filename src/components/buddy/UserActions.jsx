import { useState } from "react";
import { useForm } from "react-hook-form";
import { Ban, Ellipsis, Flag, UserMinus } from "lucide-react";
import toast from "react-hot-toast";
import { useBlockUserMutation, useReportUserMutation } from "@/app/api";
import { REPORT_REASONS } from "@/lib/constants";
import { errMsg } from "@/lib/utils";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Field, inputCls } from "@/components/ui/Field";

/** ⋯ menu with Block / Report (and optionally Remove buddy) for any user. */
export default function UserActions({ userId, name, onBlocked, onRemove, light }) {
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState(null); // "block" | "report" | "remove"
  const [blockUser, { isLoading: blocking }] = useBlockUserMutation();
  const [reportUser, { isLoading: reporting }] = useReportUserMutation();
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: { reason: "", description: "" } });

  const doBlock = async () => {
    try {
      await blockUser(userId).unwrap();
      toast.success(`${name} is blocked`);
      setModal(null);
      onBlocked?.();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const doReport = async (v) => {
    try {
      await reportUser({ userId, reason: v.reason, ...(v.description.trim() ? { description: v.description.trim() } : {}) }).unwrap();
      toast.success("Report sent. Thanks for keeping the gym safe.");
      reset(); setModal(null);
    } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-label={`More actions for ${name}`} aria-expanded={open}
        className={`grid size-9 place-items-center rounded-full transition ${light ? "bg-black/45 text-white backdrop-blur hover:bg-black/60" : "hover:bg-card2"}`}>
        <Ellipsis className="size-5" />
      </button>
      {open && (
        <>
          <button className="fixed inset-0 z-40 cursor-default" aria-label="Close menu" onClick={() => setOpen(false)} />
          <ul className="absolute right-0 top-11 z-50 w-48 overflow-hidden rounded-2xl border border-line bg-card p-1 text-sm font-semibold shadow-soft">
            {onRemove && <li><button className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-card2" onClick={() => { setOpen(false); setModal("remove"); }}><UserMinus className="size-4" />Remove buddy</button></li>}
            <li><button className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-card2" onClick={() => { setOpen(false); setModal("report"); }}><Flag className="size-4" />Report</button></li>
            <li><button className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-rose hover:bg-rose/10" onClick={() => { setOpen(false); setModal("block"); }}><Ban className="size-4" />Block</button></li>
          </ul>
        </>
      )}

      <Modal open={modal === "block"} onClose={() => setModal(null)} title={`Block ${name}?`}>
        <p className="text-sm text-muted">They will vanish from your suggestions, and any chat or pending request between you ends. You can unblock later in Settings.</p>
        <div className="mt-6 flex justify-end gap-2"><Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button><Button variant="danger" loading={blocking} onClick={doBlock}>Block</Button></div>
      </Modal>

      <Modal open={modal === "remove"} onClose={() => setModal(null)} title={`Remove ${name}?`}>
        <p className="text-sm text-muted">The chat will close for both of you. You can match again later if you meet through suggestions.</p>
        <div className="mt-6 flex justify-end gap-2"><Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button><Button variant="danger" onClick={() => { setModal(null); onRemove(); }}>Remove</Button></div>
      </Modal>

      <Modal open={modal === "report"} onClose={() => setModal(null)} title={`Report ${name}`}>
        <form onSubmit={handleSubmit(doReport)} className="space-y-4" noValidate>
          <Field label="Reason" error={errors.reason?.message}>
            <select className={inputCls} {...register("reason", { required: "Pick a reason" })}>
              <option value="">Select…</option>
              {REPORT_REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </Field>
          <Field label="Details (optional)" error={errors.description?.message}>
            <textarea rows={4} className={inputCls} placeholder="What happened?" {...register("description", { maxLength: { value: 1000, message: "Max 1000 characters" } })} />
          </Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" loading={reporting}>Send report</Button></div>
        </form>
      </Modal>
    </div>
  );
}
