import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCreatePreferenceMutation, useCreateProfileMutation } from "@/app/api";
import { profileCreated } from "@/features/auth/authSlice";
import { buildPrefPayload, buildProfilePayload, prefDefaults, profileDefaults } from "@/lib/payloads";
import { errMsg } from "@/lib/utils";
import Logo from "@/components/ui/Logo";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Button from "@/components/ui/Button";
import GridTrail from "@/components/motion/GridTrail";
import { AboutFields, CityField, LocationField, PreferenceFields, TrainingFields } from "@/components/forms/Fields";

const STEPS = [
  { title: "About you", sub: "The basics other lifters will see.", fields: ["gender", "dateOfBirth", "bio"] },
  { title: "Your training", sub: "So we can match you with people who train like you.", fields: ["fitnessGoal", "experienceLevel", "workoutType", "gymName"] },
  { title: "Your location", sub: "We need it to find people near you.", fields: ["location", "city"] },
  { title: "Your ideal buddy", sub: "Only people who fit this (and whom you fit) will show up.", fields: ["ageMin", "ageMax", "maxDistance"] },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const name = useSelector((s) => s.auth.user?.name?.split(" ")[0]);
  const [createProfile, { isLoading: l1 }] = useCreateProfileMutation();
  const [createPreference, { isLoading: l2 }] = useCreatePreferenceMutation();
  const form = useForm({ defaultValues: { ...profileDefaults, ...prefDefaults }, mode: "onTouched" });
  const { control, register, formState: { errors }, watch, trigger, handleSubmit, setValue, getValues } = form;
  const last = step === STEPS.length - 1;

  const go = async (d) => {
    if (d > 0 && !(await trigger(STEPS[step].fields))) return;
    setDir(d);
    setStep((s) => s + d);
  };

  const onSubmit = async (values) => {
    try {
      try { await createProfile(buildProfilePayload(values)).unwrap(); }
      catch (e) { if (e?.status !== 409) throw e; } // already created on a previous attempt
      try { await createPreference(buildPrefPayload(values)).unwrap(); }
      catch (e) { if (e?.status !== 409) throw e; }
      dispatch(profileCreated());
      toast.success("You're in. Here's who is nearby.");
      navigate("/discover", { replace: true });
    } catch (e) {
      toast.error(errMsg(e, "Could not save your profile"));
    }
  };

  return (
    <div className="relative min-h-svh overflow-hidden">
      <GridTrail />
      <header className="relative mx-auto flex max-w-xl items-center justify-between px-5 py-5"><Logo /><ThemeToggle /></header>
      <main className="relative mx-auto max-w-xl px-5 pb-16">
        <div className="mb-8 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1}>
          {STEPS.map((_, i) => (
            <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <motion.span className="block h-full bg-accent" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.4 }} />
            </span>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <AnimatePresence mode="wait" custom={dir}>
            <motion.section key={step} custom={dir}
              initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.25 }}>
              <h1 className="display text-4xl font-extrabold">{step === 0 && name ? `Hey ${name}. ` : ""}{STEPS[step].title}</h1>
              <p className="mt-1 mb-7 text-sm text-muted">{STEPS[step].sub}</p>
              {step === 0 && <AboutFields {...{ control, register, errors }} />}
              {step === 1 && <TrainingFields {...{ control, register, errors, watch }} />}
              {step === 2 && (<div className="space-y-6"><LocationField {...{ control, setValue, getValues }} /><CityField control={control} /></div>)}
              {step === 3 && <PreferenceFields {...{ control, register, errors, watch }} />}
            </motion.section>
          </AnimatePresence>

          <div className="mt-10 flex items-center justify-between">
            <Button type="button" variant="ghost" onClick={() => go(-1)} className={step === 0 ? "invisible" : ""}><ArrowLeft className="size-4.5" />Back</Button>
            {last
              ? <Button type="submit" size="lg" loading={l1 || l2}>Finish and find buddies</Button>
              : <Button type="button" size="lg" onClick={() => go(1)}>Continue<ArrowRight className="size-4.5" /></Button>}
          </div>
        </form>
      </main>
    </div>
  );
}
