import { useState } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { LogOut } from "lucide-react";
import {
  useChangePasswordMutation, useDeactivateAccountMutation, useDeleteAccountMutation,
  useGetBlockedQuery, useGetMyReportsQuery, useUnblockUserMutation,
} from "@/app/api";
import { loggedOut } from "@/features/auth/authSlice";
import { disconnectSocket } from "@/lib/socket";
import useLogout from "@/lib/useLogout";
import { errMsg, timeAgo } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { Field, inputCls } from "@/components/ui/Field";
import Modal from "@/components/ui/Modal";
import { PageTitle } from "@/components/ui/States";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { api } from "@/app/api";
import { useNavigate } from "react-router-dom";

const Card = ({ title, children, danger }) => (
  <section className={`rounded-3xl border bg-card p-6 ${danger ? "border-rose/40" : "border-line"}`}>
    <h2 className={`display-tight mb-4 text-lg font-bold ${danger ? "text-rose" : ""}`}>{title}</h2>
    {children}
  </section>
);

function PasswordForm() {
  const [change, { isLoading }] = useChangePasswordMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm({ defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" } });

  const onSubmit = async (v) => {
    try {
      await change(v).unwrap();
      // backend revokes every session and clears cookies → we just reset local state
      disconnectSocket(); dispatch(loggedOut()); dispatch(api.util.resetApiState()); reset();
      toast.success("Password changed. Please log in again.");
      navigate("/login", { replace: true });
    } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Field label="Current password" error={errors.currentPassword?.message}>
        <input type="password" autoComplete="current-password" className={inputCls} {...register("currentPassword", { required: "Required" })} />
      </Field>
      <Field label="New password" error={errors.newPassword?.message} hint="At least 8 characters">
        <input type="password" autoComplete="new-password" className={inputCls}
          {...register("newPassword", { required: "Required", minLength: { value: 8, message: "At least 8 characters" },
            validate: { size: (v) => new TextEncoder().encode(v).length <= 72 || "Too long (max 72 bytes)", differs: (v) => v !== watch("currentPassword") || "Must differ from current password" } })} />
      </Field>
      <Field label="Confirm new password" error={errors.confirmPassword?.message}>
        <input type="password" autoComplete="new-password" className={inputCls}
          {...register("confirmPassword", { required: "Required", validate: (v) => v === watch("newPassword") || "Passwords do not match" })} />
      </Field>
      <Button type="submit" loading={isLoading}>Change password</Button>
    </form>
  );
}

export default function Settings() {
  const logout = useLogout();
  const email = useSelector((s) => s.auth.user?.email);
  const { data: blocked = [] } = useGetBlockedQuery();
  const { data: reports = [] } = useGetMyReportsQuery();
  const [unblock] = useUnblockUserMutation();
  const [deactivate, { isLoading: deactivating }] = useDeactivateAccountMutation();
  const [del, { isLoading: deleting }] = useDeleteAccountMutation();
  const [modal, setModal] = useState(null);
  const [confirmText, setConfirmText] = useState("");

  return (
    <>
      <PageTitle title="Settings" sub={email} />
      <div className="space-y-6">
        <Card title="Appearance">
          <div className="flex items-center justify-between"><p className="text-sm text-muted">Switch between the dark and light theme.</p><ThemeToggle /></div>
        </Card>

        <Card title="Password"><PasswordForm /></Card>

        <Card title="Blocked people">
          {!blocked.length ? <p className="text-sm text-muted">You haven't blocked anyone.</p> : (
            <ul className="divide-y divide-line">
              {blocked.map((b) => (
                <li key={b._id} className="flex items-center gap-3 py-3">
                  <Avatar name={b.blockedUser?.name ?? "?"} seed={b.blockedUser?._id} />
                  <span className="flex-1 truncate font-semibold">{b.blockedUser?.name ?? "Deleted user"}</span>
                  <Button size="sm" variant="outline" onClick={() => unblock(b.blockedUser._id).unwrap().then(() => toast.success("Unblocked")).catch((e) => toast.error(errMsg(e)))}>Unblock</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Reports you've sent">
          {!reports.length ? <p className="text-sm text-muted">No reports.</p> : (
            <ul className="divide-y divide-line text-sm">
              {reports.map((r) => (
                <li key={r._id} className="flex items-center justify-between gap-3 py-3">
                  <span><span className="font-semibold">{r.reportedUser?.name ?? "Deleted user"}</span> <span className="text-muted">· {r.reason.replace(/-/g, " ")}</span></span>
                  <span className="shrink-0 text-xs text-muted">{r.status} · {timeAgo(r.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Session">
          <Button variant="outline" onClick={() => logout("Logged out")}><LogOut className="size-4.5" />Log out</Button>
        </Card>

        <Card title="Danger zone" danger>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => setModal("deactivate")}>Deactivate account</Button>
            <Button variant="danger" onClick={() => setModal("delete")}>Delete account</Button>
          </div>
        </Card>
      </div>

      <Modal open={modal === "deactivate"} onClose={() => setModal(null)} title="Deactivate your account?">
        <p className="text-sm text-muted">You'll be logged out and hidden from everyone. Your data stays, but you can't log in while the account is inactive.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
          <Button variant="danger" loading={deactivating} onClick={async () => {
            try { await deactivate().unwrap(); setModal(null); await logout("Account deactivated"); } catch (e) { toast.error(errMsg(e)); }
          }}>Deactivate</Button>
        </div>
      </Modal>

      <Modal open={modal === "delete"} onClose={() => { setModal(null); setConfirmText(""); }} title="Delete your account forever?">
        <p className="text-sm text-muted">This permanently deletes your profile, buddies, chats and notifications. It can't be undone.</p>
        <Field label="Type DELETE to confirm" className="mt-4">
          <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} className={inputCls} autoComplete="off" />
        </Field>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => { setModal(null); setConfirmText(""); }}>Cancel</Button>
          <Button variant="danger" loading={deleting} disabled={confirmText !== "DELETE"} onClick={async () => {
            try { await del().unwrap(); setModal(null); await logout("Account deleted"); } catch (e) { toast.error(errMsg(e)); }
          }}>Delete forever</Button>
        </div>
      </Modal>
    </>
  );
}
