import { avatarGradient, cn, initials } from "@/lib/utils";

export default function Avatar({ name, src, className, seed }) {
  return src ? (
    <img src={src} alt={name} loading="lazy" className={cn("size-10 rounded-full object-cover", className)} />
  ) : (
    <span aria-label={name} style={{ background: avatarGradient(seed || name) }}
      className={cn("grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white", className)}>
      {initials(name)}
    </span>
  );
}
