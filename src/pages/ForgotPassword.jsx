import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { MailCheck } from "lucide-react";
import toast from "react-hot-toast";
import { useForgotPasswordMutation } from "@/app/api";
import { errMsg } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { Field, inputCls } from "@/components/ui/Field";

const RESEND_SECONDS = 60; // matches the backend's one-email-per-minute rule

export default function ForgotPassword() {
  const [send, { isLoading }] = useForgotPasswordMutation();
  const [sentTo, setSentTo] = useState(null);
  const [wait, setWait] = useState(0);
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { email: "" } });

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const submit = async ({ email }) => {
    try {
      await send({ email }).unwrap();
      setSentTo(email);
      setWait(RESEND_SECONDS);
    } catch (e) {
      // 429 = the backend's rate limit (3 requests per hour)
      toast.error(e?.status === 429 ? "Too many attempts. Please try again in an hour." : errMsg(e, "Could not send the reset link"));
    }
  };

  if (sentTo) {
    return (
      <div className="text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-teal/15 text-teal"><MailCheck className="size-8" /></span>
        <h1 className="display mt-6 text-3xl font-extrabold">Check your inbox</h1>
        <p className="mx-auto mt-2 max-w-xs text-sm text-muted">If an account exists for {sentTo}, a reset link is on its way. It expires in 15 minutes. Check your spam folder too.</p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <Button variant="outline" disabled={wait > 0} loading={isLoading} onClick={() => submit({ email: sentTo })}>
            {wait > 0 ? `Resend in ${wait}s` : "Send it again"}
          </Button>
          <Link to="/login" className="text-sm font-semibold text-accent hover:underline">Back to login</Link>
        </div>
      </div>
    );
  }
  return (
    <>
      <h1 className="display text-4xl font-extrabold">Reset your password</h1>
      <p className="mt-2 text-sm text-muted">Enter your email and we will send you a reset link.</p>
      <form onSubmit={handleSubmit(submit)} className="mt-8 space-y-4" noValidate>
        <Field label="Email" error={errors.email?.message}>
          <input type="email" autoComplete="email" className={inputCls}
            {...register("email", { required: "Enter your email", pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email" } })} />
        </Field>
        <Button type="submit" size="lg" loading={isLoading} className="w-full">Send reset link</Button>
      </form>
      <p className="mt-6 text-center text-sm"><Link to="/login" className="font-semibold text-accent hover:underline">Back to login</Link></p>
    </>
  );
}
