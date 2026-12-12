import { ChevronDown } from "lucide-react";

/** Native <details> accordion: every answer is in the HTML (crawlers and AI assistants read it), no JavaScript needed. */
export default function FaqSection({ items, heading = "Frequently asked questions" }) {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="relative px-5 pb-24 pt-6">
      <div className="mx-auto max-w-3xl">
        <h2 id="faq-heading" className="display mb-8 text-center text-3xl font-bold sm:text-4xl">{heading}</h2>
        <div className="space-y-3">
          {items.map(({ q, a }) => (
            <details key={q} className="group rounded-2xl border border-line bg-card px-5 py-4 transition open:shadow-soft">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                <h3 className="text-base font-bold">{q}</h3>
                <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="mt-3 leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
