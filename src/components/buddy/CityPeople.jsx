import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { useGetCityPeopleQuery } from "@/app/api";
import { EXPERIENCE, GOALS, labelOf } from "@/lib/constants";
import { avatarGradient, initials } from "@/lib/utils";
import Button from "@/components/ui/Button";

const REL = { connected: "Buddy", request_sent: "Requested", request_received: "Wants to connect" };

/** Everyone in your city who has visibility on, nearest first. */
export default function CityPeople() {
  const [limit, setLimit] = useState(6);
  const navigate = useNavigate();
  const { data, isLoading, isFetching } = useGetCityPeopleQuery({ page: 1, limit });

  if (isLoading) {
    return <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3" aria-hidden>{Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-card2" />)}</div>;
  }

  if (data?.needsCity) {
    return (
      <section className="mb-8 rounded-3xl border border-dashed border-accent/50 bg-accent/5 p-6 text-center">
        <MapPin className="mx-auto mb-2 size-7 text-accent" />
        <h2 className="display-tight text-lg font-bold">See who trains in your city</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Add your city to your profile and everyone nearby who is visible shows up here, nearest first.</p>
        <Button to="/profile" size="sm" className="mt-4">Add my city</Button>
      </section>
    );
  }

  const people = data?.data ?? [];
  const total = data?.pagination?.total ?? 0;
  if (!people.length) return null;

  return (
    <section aria-label={`People in ${data.city}`} className="mb-10">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="display-tight text-lg font-bold">People in {data.city}</h2>
        <p className="text-xs text-muted">{total} visible · nearest first</p>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {people.map((p, i) => (
          <motion.li key={p.userId} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.05 }}>
            <button onClick={() => navigate(`/u/${p.userId}`)} className="group block w-full overflow-hidden rounded-3xl border border-line bg-card text-left transition hover:-translate-y-1 hover:shadow-soft">
              <div className="relative aspect-[4/4.4] overflow-hidden" style={{ background: avatarGradient(p.userId) }}>
                {p.profilePhoto
                  ? <img src={p.profilePhoto} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105" />
                  : <span className="absolute inset-0 grid place-items-center font-display text-6xl font-black text-white/90">{initials(p.name)}</span>}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                {p.distanceKm != null && <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] font-bold text-white backdrop-blur"><MapPin className="size-3" />{p.distanceKm < 1 ? "< 1" : p.distanceKm} km</span>}
                {REL[p.relationship] && <span className="absolute right-2.5 top-2.5 rounded-full bg-accent px-2 py-1 text-[11px] font-bold text-accent-ink">{REL[p.relationship]}</span>}
                <div className="absolute inset-x-3 bottom-3 text-white">
                  <p className="truncate font-bold">{p.name}</p>
                  <p className="truncate text-xs text-white/80">{[p.fitnessGoal && labelOf(GOALS, p.fitnessGoal), p.experienceLevel && labelOf(EXPERIENCE, p.experienceLevel)].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
            </button>
          </motion.li>
        ))}
      </ul>

      {total > people.length && (
        <div className="mt-4 text-center"><Button variant="outline" size="sm" loading={isFetching} onClick={() => setLimit((l) => Math.min(l + 12, 50))}>Show more</Button></div>
      )}
      <p className="mt-3 text-center text-xs text-muted">Don't want to be listed? Turn off visibility in <Link to="/profile" className="font-semibold text-accent hover:underline">your profile</Link>.</p>
    </section>
  );
}
