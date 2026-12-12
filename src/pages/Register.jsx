import { useState } from "react";
import GoogleButton from "@/components/ui/GoogleButton";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { useRegisterMutation } from "@/app/api";
import { loggedIn } from "@/features/auth/authSlice";
import { errMsg } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { Field, inputCls } from "@/components/ui/Field";

export default function Register() {
  const [registerUser, { isLoading }] = useRegisterMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { name: "", email: "", password: "", confirm: "" },
  });

  const onSubmit = async ({ name, email, password }) => {
    try {
      const res = await registerUser({ name: name.trim(), email, password }).unwrap();
      dispatch(loggedIn(res.data.user)); // backend already sets the auth cookies on register
      toast.success("Account created. Now set up your profile.");
      navigate("/onboarding", { replace: true });
    } catch (e) {
      toast.error(errMsg(e, "Could not create account"));
    }
  };

  return (
    <>
      <h1 className="display text-4xl font-extrabold">Create your account</h1>
      <p className="mt-2 text-sm text-muted">Takes a minute. Profile setup comes next.</p>
      <div className="mt-8"><GoogleButton label="Sign up with Google" /></div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Name" error={errors.name?.message}>
          <input autoComplete="name" placeholder="Your name" className={inputCls}
            {...register("name", { required: "Enter your name", minLength: { value: 2, message: "At least 2 characters" }, maxLength: { value: 50, message: "At most 50 characters" } })} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <input type="email" autoComplete="email" placeholder="you@example.com" className={inputCls}
            {...register("email", { required: "Enter your email", pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email" } })} />
        </Field>
        <Field label="Password" error={errors.password?.message} hint="At least 8 characters">
          <div className="relative">
            <input type={show ? "text" : "password"} autoComplete="new-password" className={`${inputCls} pr-12`}
              {...register("password", {
                required: "Choose a password",
                minLength: { value: 8, message: "At least 8 characters" },
                validate: (v) => new TextEncoder().encode(v).length <= 72 || "Password is too long (max 72 bytes)",
              })} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-fg">
              {show ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
            </button>
          </div>
        </Field>
        <Field label="Confirm password" error={errors.confirm?.message}>
          <input type={show ? "text" : "password"} autoComplete="new-password" className={inputCls}
            {...register("confirm", { required: "Repeat your password", validate: (v) => v === watch("password") || "Passwords do not match" })} />
        </Field>
        <Button type="submit" size="lg" loading={isLoading} className="w-full">Create account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">Already training with us? <Link to="/login" className="font-semibold text-accent hover:underline">Log in</Link></p>
    </>
  );
}
