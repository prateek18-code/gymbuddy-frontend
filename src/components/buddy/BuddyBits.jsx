import { Dumbbell, MapPin, Sparkles } from "lucide-react";
import { EXPERIENCE, GOALS, WORKOUTS, labelOf } from "@/lib/constants";
import { avatarGradient, cn, initials } from "@/lib/utils";

export const ScoreBadge = ({ score, className }) => (
  <span className={cn("inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-bold text-white backdrop-blur", className)}>
    <Sparkles className="size-3.5 text-amber" />{score}% match
  </span>
);

export const DistanceBadge = ({ km, className }) =>
  km == null ? null : (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-bold text-white backdrop-blur", className)}>
      <MapPin className="size-3.5" />{km < 1 ? "< 1" : km} km
    </span>
  );

/** Photo if they have one; otherwise a big initials block with their own gradient. */
export const BuddyPhoto = ({ buddy, className }) => (
  <div className={cn("overflow-hidden", className)} style={{ background: avatarGradient(buddy.userId) }}>
    {buddy.profilePhoto
      ? <img src={buddy.profilePhoto} alt={buddy.name} draggable={false} loading="lazy" className="absolute inset-0 size-full select-none object-cover" />
      : <span className="absolute inset-0 grid place-items-center font-display text-[7rem] font-black text-white/90">{initials(buddy.name)}</span>}
  </div>
);

export const Tag = ({ children, tone = "plain" }) => (
  <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold",
    tone === "glass" ? "bg-white/18 text-white backdrop-blur" : tone === "accent" ? "bg-accent/15 text-accent" : "bg-card2 text-fg")}>
    {children}
  </span>
);

export const BuddyTags = ({ buddy, tone }) => (
  <div className="flex flex-wrap gap-1.5">
    {buddy.fitnessGoal && <Tag tone={tone}>{labelOf(GOALS, buddy.fitnessGoal)}</Tag>}
    {buddy.experienceLevel && <Tag tone={tone}>{labelOf(EXPERIENCE, buddy.experienceLevel)}</Tag>}
    {buddy.workoutType?.map((w) => <Tag key={w} tone={tone}>{labelOf(WORKOUTS, w)}</Tag>)}
    {buddy.gym?.gymName && <Tag tone={tone}><Dumbbell className="mr-1 inline size-3" />{buddy.gym.gymName}</Tag>}
  </div>
);
