import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence } from "framer-motion";
import { Camera, Plus, Zap } from "lucide-react";
import { api, useGetInstantFeedQuery, useGetMyProfileQuery } from "@/app/api";
import Avatar from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import InstantComposer from "./InstantComposer";
import InstantSentSheet from "./InstantSentSheet";
import InstantViewer from "./InstantViewer";

const NONE = []; // stable reference so useMemo does not re-run on every render

const Ring = ({ children }) => (
  <span className="block rounded-full bg-gradient-to-tr from-accent via-amber to-rose p-[2.5px]">
    <span className="block rounded-full bg-bg p-[2px]">{children}</span>
  </span>
);

/** Row at the top of the Feed: send an instant, see what you sent, open what's waiting for you. */
export default function InstantsStrip() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const { data: profile } = useGetMyProfileQuery();
  const { data } = useGetInstantFeedQuery(undefined, { pollingInterval: 30_000, refetchOnFocus: true });
  const [composer, setComposer] = useState(false);
  const [sent, setSent] = useState(false);
  const [viewer, setViewer] = useState(null); // index into `items`

  const mine = data?.mine ?? NONE;
  const groups = data?.groups ?? NONE;

  // Everything waiting for me, flattened in watch order, plus where each person's first instant starts
  const { items, starts } = useMemo(() => {
    const list = [];
    const startAt = {};
    groups.forEach((g) => {
      startAt[g.user._id] = list.length;
      g.instants.forEach((instant) => list.push({ user: g.user, instant }));
    });
    return { items: list, starts: startAt };
  }, [groups]);

  const closeViewer = () => {
    setViewer(null);
    dispatch(api.util.invalidateTags(["Instants"])); // opened ones disappear from the row
  };

  return (
    <section aria-label="Instants" className="mb-8">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="display-tight flex items-center gap-1.5 text-lg font-bold"><Zap className="size-4.5 text-accent" fill="currentColor" />Instants</h2>
        <p className="text-xs text-muted">Open once, then it's gone</p>
      </div>

      <ul className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-1">
        <li className="w-[68px] shrink-0 text-center">
          <button onClick={() => setComposer(true)} className="group block w-full" aria-label="Send an instant">
            <span className="relative mx-auto grid size-[68px] place-items-center rounded-full border-2 border-dashed border-accent/60 bg-accent/10 text-accent transition group-hover:scale-105">
              <Camera className="size-6" />
              <span className="absolute -bottom-0.5 -right-0.5 grid size-6 place-items-center rounded-full border-2 border-bg bg-accent text-accent-ink"><Plus className="size-3.5" strokeWidth={3} /></span>
            </span>
            <span className="mt-1.5 block text-[11px] font-semibold">Send instant</span>
          </button>
        </li>

        {mine.length > 0 && (
          <li className="w-[68px] shrink-0 text-center">
            <button onClick={() => setSent(true)} className="group block w-full" aria-label="See instants you sent">
              <span className="relative block rounded-full bg-line p-[2.5px]">
                <span className="block rounded-full bg-bg p-[2px]"><Avatar name={user?.name ?? "You"} src={profile?.profilePhoto} className="size-[58px] transition group-hover:scale-105" /></span>
                <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full border-2 border-bg bg-card2 px-1 text-[10px] font-bold leading-4">{mine.length}</span>
              </span>
              <span className="mt-1.5 block truncate text-[11px] font-semibold">Sent</span>
            </button>
          </li>
        )}

        {groups.map((g) => (
          <li key={g.user._id} className="w-[68px] shrink-0 text-center">
            <button onClick={() => setViewer(starts[g.user._id])} className="group relative block w-full" aria-label={`Open ${g.instants.length} instant${g.instants.length > 1 ? "s" : ""} from ${g.user.name}`}>
              <Ring><Avatar name={g.user.name} src={g.user.profilePhoto} seed={g.user._id} className="size-[58px] transition group-hover:scale-105" /></Ring>
              <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full border-2 border-bg bg-accent px-1 text-[10px] font-bold leading-4 text-accent-ink">{g.instants.length}</span>
              <span className={cn("mt-1.5 block truncate text-[11px] font-bold")}>{g.user.name.split(" ")[0]}</span>
            </button>
          </li>
        ))}

        {!groups.length && (
          <li className="flex min-w-56 items-center text-xs text-muted">Instants from your buddies and people in your city show up here.</li>
        )}
      </ul>

      <InstantComposer open={composer} onClose={() => setComposer(false)} />
      <InstantSentSheet open={sent} onClose={() => setSent(false)} mine={mine} onNew={() => { setSent(false); setComposer(true); }} />
      <AnimatePresence>
        {viewer !== null && items[viewer] && <InstantViewer key="viewer" items={items} startIndex={viewer} onClose={closeViewer} />}
      </AnimatePresence>
    </section>
  );
}
