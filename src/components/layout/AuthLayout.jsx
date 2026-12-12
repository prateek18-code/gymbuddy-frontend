import { Outlet } from "react-router-dom";
import { motion } from "framer-motion";
import Logo from "@/components/ui/Logo";
import ThemeToggle from "@/components/ui/ThemeToggle";
import GridTrail from "@/components/motion/GridTrail";

export default function AuthLayout() {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between"><Logo /><ThemeToggle /></div>
        <motion.div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: "easeOut" }}>
          <Outlet />
        </motion.div>
      </div>

      <aside className="relative hidden overflow-hidden lg:block"
        style={{ background: "linear-gradient(170deg, var(--hero-top), var(--hero-mid) 55%, var(--bg))" }}>
        <GridTrail className="[&_.grid-lines]:opacity-60" />
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <p className="display max-w-md text-5xl font-extrabold">
            <span className="block font-light">Lift heavier.</span>
            Never alone.
          </p>
          <p className="mt-4 max-w-sm text-white/85">Match with people nearby who train like you, then book the next session in chat.</p>
        </div>
      </aside>
    </div>
  );
}
