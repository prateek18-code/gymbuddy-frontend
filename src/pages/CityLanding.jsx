import { Link, useParams } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";
import { EXPERIENCE, GOALS, WORKOUTS } from "@/lib/constants";
import { FAQ, SITE, cityFaq, getCity } from "@/seo/site";
import Button from "@/components/ui/Button";
import FaqSection from "@/components/marketing/FaqSection";
import SiteFooter from "@/components/marketing/SiteFooter";
import RouteError from "@/pages/RouteError";
import { Navbar, STEPS } from "@/pages/Landing";
import { cn } from "@/lib/utils";

const Chips = ({ title, items }) => (
  <div>
    <h3 className="mb-3 font-bold">{title}</h3>
    <ul className="flex flex-wrap gap-2">
      {items.map((i) => <li key={i.value} className="rounded-full border border-line bg-card px-3.5 py-1.5 text-sm font-medium">{i.label}</li>)}
    </ul>
  </div>
);

/** /gym-buddy/:city. Prerendered at build time so search engines and AI assistants can read it without running JavaScript. */
export default function CityLanding() {
  const { city: slug } = useParams();
  const city = getCity(slug);

  if (!city) return <RouteError notFound />;

  const neighbours = city.neighbours.map(getCity).filter(Boolean);
  const faq = [...cityFaq(city), ...FAQ.slice(1, 3)];

  return (
    <div>
      <Navbar sections={false} />

      <main>
        <section className="relative overflow-hidden px-5 pb-24 pt-36 text-center text-white"
          style={{ background: "linear-gradient(180deg, var(--hero-top) 0%, var(--hero-mid) 55%, var(--bg) 100%)" }}>
          <div className="relative mx-auto max-w-3xl">
            <p className="mx-auto mb-5 flex w-fit items-center gap-1.5 rounded-full border border-white/30 px-3.5 py-1.5 text-xs font-semibold backdrop-blur-sm">
              <MapPin className="size-3.5" />{city.name}, {city.state}
            </p>
            <h1 className="display text-[clamp(2.4rem,7vw,5rem)] font-black">Find a gym partner in {city.name}</h1>
            <p className="mx-auto mt-6 max-w-xl text-base text-white/90 sm:text-lg">{city.blurb}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button to="/register" size="lg" variant="dark">Start matching<ArrowRight className="size-4.5" /></Button>
              <Button to="/login" size="lg" variant="glass">I have an account</Button>
            </div>
          </div>
        </section>

        <section className="px-5 pb-20 pt-4">
          <div className="mx-auto max-w-5xl">
            <h2 className="display mb-3 text-center text-3xl font-bold sm:text-4xl">How it works in {city.name}</h2>
            <p className="mx-auto mb-10 max-w-2xl text-center text-muted">{SITE.shortDefinition}</p>
            <ol className="grid gap-4 md:grid-cols-3">
              {STEPS.map(({ n, icon: Icon, title, text, tone }) => (
                <li key={n} className={cn("flex min-h-64 flex-col rounded-3xl p-6", tone)}>
                  <span className="grid size-8 place-items-center rounded-full bg-card text-xs font-bold">{n}</span>
                  <span className="mt-6 grid size-14 place-items-center rounded-2xl bg-card shadow-soft"><Icon className="size-6" /></span>
                  <h3 className="display-tight mt-auto pt-6 text-lg font-bold">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="px-5 pb-20">
          <div className="mx-auto max-w-5xl rounded-3xl border border-line bg-card p-6 sm:p-10">
            <h2 className="display-tight mb-2 text-2xl font-bold sm:text-3xl">Match on what matters for your training</h2>
            <p className="mb-8 max-w-2xl text-muted">Everyone in {city.name} sets their own goal, level and style, so you meet people who actually train the way you do.</p>
            <div className="grid gap-8 sm:grid-cols-3">
              <Chips title="Goals" items={GOALS} />
              <Chips title="Experience" items={EXPERIENCE} />
              <Chips title="Workout styles" items={WORKOUTS} />
            </div>
          </div>
        </section>

        <FaqSection items={faq} heading={`Gym partners in ${city.name}: your questions`} />

        {neighbours.length > 0 && (
          <section className="px-5 pb-20 text-center">
            <h2 className="display-tight mb-4 text-xl font-bold">Also training nearby</h2>
            <ul className="flex flex-wrap justify-center gap-3">
              {neighbours.map((n) => (
                <li key={n.slug}><Link className="rounded-full border border-line bg-card px-5 py-2.5 text-sm font-semibold transition hover:border-accent hover:text-accent" to={`/gym-buddy/${n.slug}`}>Gym partner in {n.name}</Link></li>
              ))}
            </ul>
          </section>
        )}

        <section className="px-5 pb-28 text-center">
          <h2 className="display text-3xl font-black sm:text-5xl">Ready to stop training alone in {city.name}?</h2>
          <div className="mt-8"><Button to="/register" size="lg">Create your profile<ArrowRight className="size-4.5" /></Button></div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
