import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { motion } from "framer-motion";
import { ArrowRight, Check, Dumbbell, Flame, MapPin, MessageCircle, ShieldCheck, UserRound, X } from "lucide-react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { scrollToId } from "@/components/motion/SmoothScroll";
import GridTrail from "@/components/motion/GridTrail";
import ScrollHeading from "@/components/motion/ScrollHeading";
import Button from "@/components/ui/Button";
import Logo from "@/components/ui/Logo";
import ThemeToggle from "@/components/ui/ThemeToggle";
import FaqSection from "@/components/marketing/FaqSection";
import SiteFooter from "@/components/marketing/SiteFooter";
import { FAQ } from "@/seo/site";
import { cn } from "@/lib/utils";

/* ---------------- small pieces ---------------- */

const HeroLine = ({ children, className }) => (
  <span className={cn("block overflow-hidden pb-[0.14em]", className)}>
    {children.split(" ").map((w, i, all) => (
      <Fragment key={i}>
        <span data-hero-word className="inline-block">{w}</span>
        {i < all.length - 1 && " "}
      </Fragment>
    ))}
  </span>
);

export function Navbar({ sections = true }) {
  const [scrolled, setScrolled] = useState(false);
  const authed = useSelector((s) => s.auth.status === "authenticated");
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 60);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-all duration-300", scrolled ? "border-b border-line bg-bg/75 backdrop-blur-xl" : "bg-transparent")}>
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-5">
        <Logo light={!scrolled} className="shrink-0 scale-90 origin-left sm:scale-100" />
        <nav hidden={!sections} className={cn("hidden items-center gap-8 text-sm font-semibold md:flex", scrolled ? "text-muted" : "text-white/85", !sections && "!hidden")}>
          <button onClick={() => scrollToId("how")} className="transition hover:text-accent">How it works</button>
          <button onClick={() => scrollToId("features")} className="transition hover:text-accent">Features</button>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle className="max-sm:size-9" />
          {authed ? (
            <Button to="/discover" size="sm" variant="dark" className="max-sm:px-3 max-sm:text-[13px]">Open app</Button>
          ) : (
            <>
              {/* phones show one button only (Sign up). Log in appears from the sm breakpoint up. */}
              <Button to="/login" size="sm" variant={scrolled ? "ghost" : "glass"} className="hidden sm:inline-flex">Log in</Button>
              <Button to="/register" size="sm" className="max-sm:px-3 max-sm:text-[13px]">Sign up</Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

const Pill = ({ initial, name, note, dark, className }) => (
  <div data-pill-wrap className={cn("absolute", className)}>
    <div data-pill>
      <div data-float className={cn("flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm shadow-xl", dark ? "bg-black text-white" : "bg-white text-black")}>
        <span className={cn("grid size-8 place-items-center rounded-full text-xs font-bold", dark ? "bg-accent text-accent-ink" : "bg-black text-white")}>{initial}</span>
        <span className="font-bold">{name}</span>
        <span className="opacity-60">{note}</span>
      </div>
    </div>
  </div>
);

export const STEPS = [
  { n: "01", icon: UserRound, title: "Build your gym profile", text: "Goal, experience, workout style and your location. Your gym name stays hidden until you choose to show it.", tone: "bg-lilac" },
  { n: "02", icon: Flame, title: "Swipe through people nearby", text: "Only people whose preferences fit yours (and who fit theirs) show up, closest and most compatible first.", tone: "bg-butter" },
  { n: "03", icon: MessageCircle, title: "Accept, chat, train", text: "Send a request. When they accept, the chat opens and you can fix the time and the lift.", tone: "bg-peach" },
];

/* ---- feature mock visuals (pure CSS, no images needed) ---- */
const SwipeMock = () => (
  <div className="relative mx-auto h-64 w-48">
    {[2, 1, 0].map((i) => (
      <div key={i} className="absolute inset-0 rounded-3xl border border-line shadow-soft"
        style={{ transform: `translateY(${i * 14}px) scale(${1 - i * 0.06}) rotate(${i === 1 ? -4 : i === 2 ? 5 : 0}deg)`, background: i === 0 ? "linear-gradient(160deg,#ff6a2b,#7a1d00)" : "var(--card)", zIndex: 3 - i }}>
        {i === 0 && (
          <div className="flex h-full flex-col justify-end p-4 text-white">
            <span className="mb-2 w-fit rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold backdrop-blur">92% match</span>
            <p className="display-tight text-xl font-extrabold">Riya, 24</p>
            <p className="flex items-center gap-1 text-xs opacity-85"><MapPin className="size-3" />0.8 km · Strength</p>
          </div>
        )}
      </div>
    ))}
    <span className="absolute -bottom-9 -left-4 z-10 grid size-12 place-items-center rounded-full bg-card shadow-soft"><X className="size-5 text-rose" /></span>
    <span className="absolute -bottom-9 -right-4 z-10 grid size-12 place-items-center rounded-full bg-accent text-accent-ink shadow-soft"><Dumbbell className="size-5" /></span>
  </div>
);

const ChatMock = () => (
  <div className="mx-auto w-64 space-y-2.5 text-sm">
    <p className="w-fit max-w-[80%] rounded-2xl rounded-bl-md bg-card px-4 py-2.5 shadow-soft">Chest day at 6?</p>
    <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-accent-ink">Yes. I'll spot your bench.</p>
    <p className="w-fit max-w-[80%] rounded-2xl rounded-bl-md bg-card px-4 py-2.5 shadow-soft">Deal. Bring chalk.</p>
    <p className="flex items-center justify-end gap-1 pr-1 text-xs text-muted"><Check className="size-3.5 text-teal" /><Check className="-ml-2.5 size-3.5 text-teal" />Read</p>
  </div>
);

const SafetyMock = () => (
  <div className="mx-auto w-64 space-y-3">
    {[["Show my gym name", false], ["Block anyone, any time", true], ["Report in two taps", true]].map(([t, on]) => (
      <div key={t} className="flex items-center justify-between rounded-2xl bg-card px-4 py-3 text-sm font-semibold shadow-soft">
        {t}
        <span className={cn("relative h-6 w-10 rounded-full", on ? "bg-teal" : "bg-card2")}><span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow", on ? "left-[18px]" : "left-0.5")} /></span>
      </div>
    ))}
  </div>
);

const FEATURES = [
  { icon: Flame, title: "Swipe through people nearby", text: "Everyone close to you who fits both sides' preferences, ranked by compatibility and distance. Swipe right to send a request, left to skip.", visual: <SwipeMock />, tone: "bg-peach" },
  { icon: MessageCircle, title: "Chat the moment they accept", text: "Live messages with sent, delivered and read ticks. Agree on the time, the gym and who brings the chalk.", visual: <ChatMock />, tone: "bg-lilac" },
  { icon: ShieldCheck, title: "You decide what others see", text: "Your gym name is private until you turn it on. Block or report anyone and they disappear from your suggestions.", visual: <SafetyMock />, tone: "bg-mint" },
];

/* ---------------- page ---------------- */

export default function Landing() {
  const root = useRef(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // 1) one orchestrated intro. If the visitor already saw the prerendered HTML, the hero is
      //    on screen, so replaying the entrance would make it blink. Skip it once.
      const rootEl = document.getElementById("root");
      const wasPrerendered = Boolean(rootEl?.dataset.prerendered);
      if (rootEl) delete rootEl.dataset.prerendered;

      if (!wasPrerendered) {
        gsap.timeline({ defaults: { ease: "power4.out" } })
          .from("[data-hero-word]", { yPercent: 115, duration: 1.1, stagger: 0.08 })
          .from("[data-hero-fade]", { opacity: 0, y: 22, duration: 0.8, stagger: 0.1 }, "-=0.7")
          .from("[data-pill]", { opacity: 0, scale: 0.8, y: 40, duration: 0.9, stagger: 0.15, ease: "back.out(1.5)" }, "-=0.6");
      }

      // 2) hero lifts away and the orange fades into the page as you scroll
      const hero = { trigger: "#hero", start: "top top", end: "bottom 25%", scrub: true };
      gsap.to("[data-hero-content]", { yPercent: -16, opacity: 0, ease: "none", scrollTrigger: hero });
      gsap.utils.toArray("[data-pill-wrap]").forEach((el, i) =>
        gsap.to(el, { y: -140 - i * 70, ease: "none", scrollTrigger: hero }));
      gsap.to("[data-arc]", { yPercent: -25, ease: "none", scrollTrigger: hero });

      // 3) pills float and lean toward the cursor
      gsap.utils.toArray("[data-float]").forEach((el, i) =>
        gsap.to(el, { y: 10, duration: 2 + i * 0.4, yoyo: true, repeat: -1, ease: "sine.inOut" }));
      const movers = gsap.utils.toArray("[data-pill]").map((el) => gsap.quickTo(el, "x", { duration: 0.9, ease: "power3.out" }));
      const onMove = (e) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        movers.forEach((to, i) => to(nx * (i % 2 ? -50 : 40)));
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      // 4) step cards rise in as a batch
      gsap.set("[data-step]", { opacity: 0, y: 70 });
      ScrollTrigger.batch("[data-step]", {
        start: "top 88%", once: true,
        onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, stagger: 0.14, ease: "power3.out" }),
      });

      // 5) feature cards stack; the previous one recedes as the next slides over it
      const cards = gsap.utils.toArray("[data-feature]");
      cards.forEach((card, i) => {
        if (i === cards.length - 1) return;
        gsap.to(card, {
          scale: 0.93, opacity: 0.55, ease: "none", transformOrigin: "50% 0%",
          scrollTrigger: { trigger: cards[i + 1], start: "top 80%", end: "top 22%", scrub: true },
        });
      });

      // 6) closing CTA
      gsap.from("[data-cta]", {
        opacity: 0, y: 50, duration: 1, stagger: 0.12, ease: "power3.out",
        scrollTrigger: { trigger: "#cta", start: "top 70%", once: true },
      });

      return () => window.removeEventListener("pointermove", onMove);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root}>
      <Navbar />

      <main>
      {/* HERO – orange gradient that dissolves into the page background */}
      <section id="hero" className="relative flex min-h-svh flex-col items-center overflow-hidden px-5 pt-32 text-center text-white"
        style={{ background: "linear-gradient(180deg, var(--hero-top) 0%, var(--hero-mid) 52%, var(--bg) 100%)" }}>
        <div data-hero-content className="relative z-10 flex flex-col items-center">
          <h1 className="display text-[clamp(2.9rem,8.5vw,6.8rem)]">
            <HeroLine className="font-light">Lift heavier.</HeroLine>{" "}
            <HeroLine className="font-black">Find your buddy.</HeroLine>
          </h1>
          <p data-hero-fade className="mt-6 max-w-xl text-base text-white/90 sm:text-lg">
            GymBuddy shows you lifters nearby who share your goals, experience and workout style. Swipe to send a request, chat once they accept.
          </p>
          <div data-hero-fade className="mt-8 flex flex-wrap justify-center gap-3">
            <Button to="/register" size="lg" variant="dark">Start matching<ArrowRight className="size-4.5" /></Button>
            <Button to="/login" size="lg" variant="glass">I have an account</Button>
          </div>
          <ul data-hero-fade className="mt-10 flex max-w-lg flex-wrap justify-center gap-2 text-xs font-semibold text-white/85">
            {["Weight training", "CrossFit", "Calisthenics", "Cardio", "Yoga"].map((t) => (
              <li key={t} className="rounded-full border border-white/30 px-3 py-1.5 backdrop-blur-sm">{t}</li>
            ))}
          </ul>
        </div>

        <div data-arc className="dot-arc absolute inset-x-0 bottom-0 h-[44%] text-white opacity-60" />
        <Pill initial="R" name="Riya" note="0.8 km away" dark className="bottom-[16%] left-[8%] sm:left-[22%]" />
        <Pill initial="A" name="Aman" note="Leg day, 6 pm" className="bottom-[8%] right-[6%] sm:right-[14%]" />
        <Pill initial="K" name="Kabir" note="Same gym" className="bottom-[28%] right-[12%] hidden opacity-60 md:block" />
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="relative px-5 pb-28 pt-20">
        <GridTrail />
        <div className="relative mx-auto max-w-5xl">
          <div className="mb-14 text-center">
            <span className="mb-5 inline-block rounded-full border border-line bg-card px-3 py-1 text-xs font-semibold">How it works</span>
            <ScrollHeading top="From training alone" bottom="to training together" />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map(({ n, icon: Icon, title, text, tone }) => (
              <motion.article key={n} data-step whileHover={{ y: -8 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className={cn("group relative flex min-h-80 flex-col rounded-3xl p-6", tone)}>
                <span className="grid size-8 place-items-center rounded-full bg-card text-xs font-bold">{n}</span>
                <div className="grid flex-1 place-items-center">
                  <span className="grid size-16 place-items-center rounded-2xl bg-card shadow-soft transition-transform duration-500 group-hover:rotate-[8deg] group-hover:scale-110">
                    <Icon className="size-7" />
                  </span>
                </div>
                <h3 className="display-tight text-lg font-bold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES – stacking cards */}
      <section id="features" className="relative px-5 pb-32 pt-10">
        <GridTrail />
        <div className="relative mx-auto max-w-5xl">
          <div className="mb-14 text-center">
            <span className="mb-5 inline-block rounded-full border border-line bg-card px-3 py-1 text-xs font-semibold">Core features</span>
            <ScrollHeading top="Built for the way" bottom="people actually train" />
          </div>
          <div className="space-y-6">
            {FEATURES.map(({ icon: Icon, title, text, visual, tone }, i) => (
              <article key={title} data-feature style={{ top: 88 + i * 14 }}
                className="sticky grid overflow-hidden rounded-3xl border border-line bg-card shadow-soft md:grid-cols-2">
                <div className={cn("grid min-h-80 place-items-center p-8", tone)}>{visual}</div>
                <div className="flex flex-col justify-center p-8 md:p-12">
                  <span className="mb-4 grid size-11 place-items-center rounded-2xl bg-accent/12 text-accent"><Icon className="size-5.5" /></span>
                  <h3 className="display-tight text-2xl font-bold sm:text-3xl">{title}</h3>
                  <p className="mt-3 max-w-sm leading-relaxed text-muted">{text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <FaqSection items={FAQ} />

      {/* CTA */}
      <section id="cta" className="relative overflow-hidden px-5 py-32 text-center">
        <GridTrail />
        <div className="relative mx-auto max-w-3xl">
          <span data-cta className="mx-auto mb-6 grid size-14 place-items-center rounded-2xl bg-accent text-accent-ink"><Dumbbell className="size-7" /></span>
          <h2 data-cta className="display text-4xl font-black sm:text-6xl">Someone near you is<br />skipping leg day alone.</h2>
          <p data-cta className="mx-auto mt-5 max-w-md text-muted">Make a profile in two minutes and see who trains close to you.</p>
          <div data-cta className="mt-8 flex justify-center gap-3">
            <Button to="/register" size="lg">Create your profile<ArrowRight className="size-4.5" /></Button>
          </div>
        </div>
      </section>

      </main>

      <SiteFooter />
    </div>
  );
}
