import { Fragment, useLayoutEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

// Words are separate inline-blocks so GSAP can animate them; real spaces between them keep the text readable
// for search engines, screen readers and copy/paste.
const Words = ({ text }) =>
  text.split(" ").map((w, i, all) => (
    <Fragment key={i}>
      <span data-w className="inline-block will-change-transform">{w}</span>
      {i < all.length - 1 && " "}
    </Fragment>
  ));

/**
 * Two-tone heading (muted first line, strong second line) whose words fill in while you scroll,
 * like the section titles in the reference video.
 */
export default function ScrollHeading({ top, bottom, tag: Tag = "h2", className }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-w]",
        { opacity: 0.1, y: 18 },
        {
          opacity: 1, y: 0, ease: "none", stagger: 0.09,
          scrollTrigger: { trigger: ref.current, start: "top 90%", end: "top 48%", scrub: 0.6 },
        },
      );
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <Tag ref={ref} className={cn("display text-center text-4xl font-bold sm:text-5xl lg:text-6xl", className)}>
      <span className="block text-muted"><Words text={top} /></span>{" "}
      <span className="block text-fg"><Words text={bottom} /></span>
    </Tag>
  );
}
