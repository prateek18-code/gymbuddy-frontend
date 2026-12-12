import { Lock } from "lucide-react";
import Button from "./Button";

/** Shown instead of a feature that needs a paid plan. */
export default function UpgradeCard({ feature = "chat" }) {
  const copy = {
    chat: { title: "Chat is a premium feature", text: "Upgrade to message your buddies and plan sessions together." },
  }[feature];

  return (
    <div className="grid place-items-center rounded-3xl border border-line bg-card px-6 py-20 text-center">
      <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-accent/12 text-accent"><Lock className="size-7" /></span>
      <h2 className="display-tight text-2xl font-bold">{copy.title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">{copy.text}</p>
      <Button to="/pricing" className="mt-6">See plans</Button>
    </div>
  );
}
