import { FEATURES } from "@/lib/features";
import { cn } from "@/lib/utils";

/**
 * Placeholder for advertising. Keeps the layout space reserved and is clearly labelled.
 * Swap the inner <div> for your ad network's tag when you're ready.
 */
export default function AdSlot({ variant = "banner", className }) {
  if (!FEATURES.ads) return null;

  return (
    <aside aria-label="Advertisement" className={cn("rounded-3xl border border-dashed border-line bg-card/60 p-4 text-center", className)}>
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Sponsored</p>
      <div className={cn("mt-2 grid place-items-center rounded-2xl bg-card2 text-sm text-muted", variant === "banner" ? "h-20" : "aspect-[4/3]")}>
        Your ad could be here
      </div>
    </aside>
  );
}
