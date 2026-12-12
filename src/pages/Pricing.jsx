import { PageTitle } from "@/components/ui/States";

// Placeholder route so links to /pricing already work. Build the plans UI here later.
export default function Pricing() {
  return (
    <>
      <PageTitle title="Plans" sub="Premium plans are coming soon." />
      <div className="rounded-3xl border border-dashed border-line p-10 text-center text-sm text-muted">
        Subscriptions aren't live yet. Everything is free for now.
      </div>
    </>
  );
}
