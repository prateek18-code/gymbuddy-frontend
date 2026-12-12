import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const MotionLink = motion.create(Link);

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors select-none disabled:pointer-events-none disabled:opacity-50";
const variants = {
  primary: "bg-accent text-accent-ink hover:brightness-110",
  dark: "bg-fg text-bg hover:opacity-90",
  outline: "border border-line bg-card/60 text-fg hover:bg-card2",
  ghost: "text-fg hover:bg-card2",
  glass: "border border-white/35 bg-white/15 text-white backdrop-blur hover:bg-white/25",
  danger: "bg-rose/15 text-rose hover:bg-rose/25",
};
const sizes = { sm: "h-9 px-4 text-sm", md: "h-11 px-6 text-sm", lg: "h-13 px-8 text-base", icon: "size-10" };

export default function Button({ variant = "primary", size = "md", loading, to, className, children, ...rest }) {
  const cls = cn(base, variants[variant], sizes[size], className);
  const tap = { whileTap: { scale: 0.96 }, whileHover: { y: -1 } };
  if (to) return <MotionLink to={to} className={cls} {...tap} {...rest}>{children}</MotionLink>;
  return (
    <motion.button className={cls} disabled={loading || rest.disabled} {...tap} {...rest}>
      {loading && <LoaderCircle className="size-4 animate-spin" />}
      {children}
    </motion.button>
  );
}
