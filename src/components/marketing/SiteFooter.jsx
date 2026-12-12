import { Link } from "react-router-dom";
import { SEO_CITIES } from "@/seo/site";
import Logo from "@/components/ui/Logo";

const linkCls = "transition hover:text-accent";

export default function SiteFooter() {
  return (
    <footer className="border-t border-line px-5 py-10 text-sm text-muted">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 sm:flex-row sm:justify-between">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-3">Find a gym partner near you. Match by goal, experience and workout style.</p>
        </div>

        <nav aria-label="Gym partners by city">
          <h3 className="mb-3 font-bold text-fg">Gym partners by city</h3>
          <ul className="space-y-2">
            {SEO_CITIES.map((c) => (
              <li key={c.slug}><Link className={linkCls} to={`/gym-buddy/${c.slug}`}>Gym partner in {c.name}</Link></li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Account">
          <h3 className="mb-3 font-bold text-fg">GymBuddy</h3>
          <ul className="space-y-2">
            <li><Link className={linkCls} to="/register">Create an account</Link></li>
            <li><Link className={linkCls} to="/login">Log in</Link></li>
          </ul>
        </nav>
      </div>
      <p className="mx-auto mt-8 max-w-5xl border-t border-line pt-6 text-center">© 2026 GymBuddy. Train safe, meet in public gyms.</p>
    </footer>
  );
}
