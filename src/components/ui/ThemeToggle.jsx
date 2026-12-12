import { useDispatch } from "react-redux";
import { Moon, Sun } from "lucide-react";
import { toggleTheme } from "@/features/theme/themeSlice";
import { cn } from "@/lib/utils";

// The icon is chosen by CSS (the <html> element already carries the right theme class before first paint),
// so the server-rendered HTML and the hydrated page are identical for dark and light visitors alike.
export default function ThemeToggle({ className }) {
  const dispatch = useDispatch();
  return (
    <button onClick={() => dispatch(toggleTheme())} aria-label="Toggle light or dark theme"
      className={cn("grid size-10 place-items-center rounded-full border border-line bg-card/70 text-fg backdrop-blur transition hover:bg-card2", className)}>
      <Sun className="hidden size-4.5 dark:block" />
      <Moon className="size-4.5 dark:hidden" />
    </button>
  );
}
