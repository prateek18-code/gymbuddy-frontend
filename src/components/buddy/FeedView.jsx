import { Fragment, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { Check, Dumbbell, MessageCircle, User } from "lucide-react";
import { useOpenDirectConversationMutation } from "@/app/apiExtra";
import { errMsg } from "@/lib/utils";
import { BuddyPhoto, BuddyTags, DistanceBadge, ScoreBadge } from "./BuddyBits";
import UserActions from "./UserActions";
import CityPeople from "./CityPeople";
import Avatar from "@/components/ui/Avatar";
import AdSlot from "@/components/ui/AdSlot";
import InstantsStrip from "@/components/instants/InstantsStrip";

const AD_EVERY = 5;

/**
 * Feed = Instants, then people in your city, then suggested lifters.
 * Suggestions include people you skipped in the swipe deck.
 */
export default function FeedView({ buddies, onLike, onBlocked, onOpen, onEnd, loadingMore, loading }) {
  const sentinel = useRef(null);
  const navigate = useNavigate();
  const [openDirect] = useOpenDirectConversationMutation();

  // Buddies chat right away. Everyone else gets a message request (first message, like Instagram).
  const message = async (b) => {
    try {
      const c = await openDirect(b.userId).unwrap();
      navigate(`/messages/${c._id}`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && onEnd(), { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [onEnd]);

  return (
    <div className="mx-auto w-full max-w-md">
      <InstantsStrip />
      <CityPeople />

      <h2 className="display-tight mb-4 text-lg font-bold">Suggested for you</h2>
      {loading && !buddies.length && (
        <div className="space-y-6" aria-hidden>{[0, 1].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-card2" />)}</div>
      )}

      <div className="space-y-8">
        {buddies.map((b, i) => (
          <Fragment key={b.userId}>
            <motion.article id={`buddy-${b.userId}`}
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }} className="overflow-hidden rounded-3xl border border-line bg-card">
              <header className="flex items-center gap-3 p-3">
                <button onClick={() => onOpen(b)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Open ${b.name}'s profile`}>
                  <Avatar name={b.name} src={b.profilePhoto} seed={b.userId} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{b.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {[b.distanceKm != null ? `${b.distanceKm < 1 ? "< 1" : b.distanceKm} km away` : b.city, b.gym?.gymName].filter(Boolean).join(" · ") || "Nearby"}
                    </span>
                  </span>
                </button>
                {b.relationship === "connected" && <span className="flex items-center gap-1 rounded-full bg-teal/15 px-2.5 py-1 text-[11px] font-bold text-teal"><Check className="size-3" />Buddy</span>}
                {b.passed && b.relationship !== "connected" && <span className="rounded-full bg-card2 px-2.5 py-1 text-[11px] font-semibold text-muted">Skipped earlier</span>}
                <UserActions userId={b.userId} name={b.name} onBlocked={() => onBlocked(b)} />
              </header>

              <button onClick={() => onOpen(b)} className="relative block w-full" aria-label={`Open ${b.name}'s profile`}>
                <BuddyPhoto buddy={b} className="relative aspect-[4/5] w-full" />
                <span className="absolute inset-x-3 top-3 flex justify-between"><ScoreBadge score={b.compatibilityScore} /><DistanceBadge km={b.distanceKm} /></span>
              </button>

              <div className="space-y-3 p-4">
                <div className="flex items-center gap-2">
                  {b.relationship === "connected" ? (
                    <Link to={`/chat/${b.connectionId}`} className="flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-accent-ink"><MessageCircle className="size-4.5" />Message</Link>
                  ) : b.relationship === "request_sent" ? (
                    <span className="flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-bold text-muted"><Check className="size-4.5" />Requested</span>
                  ) : b.relationship === "request_received" ? (
                    <Link to="/requests" className="flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-accent-ink"><Dumbbell className="size-4.5" strokeWidth={2.4} />Respond</Link>
                  ) : (
                    <motion.button whileTap={{ scale: 0.88 }} onClick={() => onLike(b)} aria-label={`Send request to ${b.name}`}
                      className="flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-accent-ink"><Dumbbell className="size-4.5" strokeWidth={2.4} />Let's lift</motion.button>
                  )}
                  {b.relationship !== "connected" && (
                    <motion.button whileTap={{ scale: 0.88 }} onClick={() => message(b)} aria-label={`Message ${b.name}`}
                      className="grid size-11 place-items-center rounded-full border border-line text-muted transition hover:text-fg"><MessageCircle className="size-5" /></motion.button>
                  )}
                  <motion.button whileTap={{ scale: 0.88 }} onClick={() => onOpen(b)}
                    className="flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-bold text-muted transition hover:text-fg"><User className="size-4.5" />Profile</motion.button>
                </div>
                {b.bio && <p className="text-sm"><span className="font-bold">{b.name.split(" ")[0]}</span> <span className="text-muted">{b.bio}</span></p>}
                <BuddyTags buddy={b} />
              </div>
            </motion.article>
            {(i + 1) % AD_EVERY === 0 && <AdSlot variant="card" />}
          </Fragment>
        ))}
      </div>

      {!loading && !buddies.length && <p className="rounded-3xl border border-dashed border-line p-8 text-center text-sm text-muted">No suggestions right now. Try widening your distance in Preferences.</p>}
      <div ref={sentinel} className="h-10" />
      {loadingMore && <p className="pb-6 text-center text-sm text-muted">Loading more…</p>}
    </div>
  );
}