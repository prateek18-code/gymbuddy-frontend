import { Link } from "react-router-dom";
import { Dumbbell } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Logo({ className, light }) {
  return (
    <Link to="/" className={cn("inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight", light ? "text-white" : "text-fg", className)}>
      <span className="grid size-8 place-items-center rounded-xl bg-accent text-accent-ink"><Dumbbell className="size-4.5" strokeWidth={2.6} /></span>
      GymBuddy
    </Link>
  );
}
