import { useEffect, useState } from "react";
import GoogleButton from "@/components/ui/GoogleButton";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { useLoginMutation } from "@/app/api";
import { loggedIn } from "@/features/auth/authSlice";
import { errMsg } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { Field, inputCls } from "@/components/ui/Field";

export default function Login() {
  const [login, { isLoading }] = useLoginMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();   
  const [params] = useSearchParams();
  const [show, setShow] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { email: "", password: "" } });

  useEffect(() => {
    const code = params.get("error");
    if (!code) return;
    const messages = {
      google_failed: "Google login failed. Please try again.",
      google_not_configured: "Google login isn't set up on the server yet.",
      account_inactive: "Your account is inactive.",
    };
    toast.error(messages[code] ?? "Login failed");
  }, [params]);

  const onSubmit = async (values) => {
    try {
      const res = await login(values).unwrap();
      dispatch(loggedIn(res.data.user));
      const next = params.get("next");
      navigate(next && next.startsWith("/") ? next : "/discover", { replace: true });
    } catch (e) {
      toast.error(errMsg(e, "Could not log in"));
    }
  };

  return (
    <>
      <h1 className="display text-4xl font-extrabold">Welcome back</h1>
      <p className="mt-2 text-sm text-muted">Log in to see who is training near you.</p>
      <div className="mt-8"><GoogleButton /></div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Email" error={errors.email?.message}>
          <input type="email" autoComplete="email" placeholder="you@example.com" className={inputCls}
            {...register("email", { required: "Enter your email", pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email" } })} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <div className="relative">
            <input type={show ? "text" : "password"} autoComplete="current-password" className={`${inputCls} pr-12`}
              {...register("password", { required: "Enter your password" })} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-fg">
              {show ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
            </button>
          </div>
        </Field>
        <div className="text-right"><Link to="/forgot-password" className="text-sm font-semibold text-accent hover:underline">Forgot password?</Link></div>
        <Button type="submit" size="lg" loading={isLoading} className="w-full">Log in</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">New here? <Link to="/register" className="font-semibold text-accent hover:underline">Create an account</Link></p>
    </>
  );
}
