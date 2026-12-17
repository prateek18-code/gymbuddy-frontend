import { useCallback, useEffect, useRef, useState } from "react";
import {
  motion,
  useAnimation,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { Dumbbell, Info, Undo2, X } from "lucide-react";
import { BuddyPhoto, BuddyTags, DistanceBadge, ScoreBadge } from "./BuddyBits";
import UserActions from "./UserActions";

const THRESHOLD = 110;

function SwipeCard({ buddy, depth, forced, onSwipe, onBlocked, onOpen }) {
  const top = depth === 0;
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-15, 15]);
  const likeOpacity = useTransform(x, [30, 140], [0, 1]);
  const nopeOpacity = useTransform(x, [-140, -30], [1, 0]);
  const controls = useAnimation();
  const flying = useRef(false);

  const fly = useCallback(
    async (dir) => {
      if (flying.current) return; // key-repeat / double click guard
      flying.current = true;
      await controls.start({
        x: dir * 720,
        rotate: dir * 24,
        opacity: 0,
        transition: { duration: 0.32, ease: "easeIn" },
      });
      onSwipe(dir > 0 ? "right" : "left", buddy);
    },
    [controls, onSwipe, buddy],
  );

  useEffect(() => {
    if (top && forced) fly(forced === "right" ? 1 : -1);
  }, [top, forced, fly]);

  return (
    <motion.div
      className="absolute inset-0"
      initial={false}
      animate={{
        scale: 1 - depth * 0.05,
        y: depth * 16,
        opacity: 1 - depth * 0.18,
      }}
      transition={{ type: "spring", damping: 24, stiffness: 260 }}
      style={{ zIndex: 10 - depth, pointerEvents: top ? "auto" : "none" }}
    >
      <motion.article
        drag={top ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.85}
        whileTap={{ cursor: "grabbing" }}
        style={{ x, rotate, touchAction: top ? "none" : "auto" }}
        animate={controls}
        onTap={() => top && onOpen(buddy)} // a tap (no drag) opens the full profile
        onDragEnd={(_, info) => {
          if (info.offset.x > THRESHOLD || info.velocity.x > 520) fly(1);
          else if (info.offset.x < -THRESHOLD || info.velocity.x < -520)
            fly(-1);
          else
            controls.start({
              x: 0,
              rotate: 0,
              transition: { type: "spring", stiffness: 400, damping: 28 },
            });
        }}
        className="relative size-full cursor-grab touch-none select-none overflow-hidden rounded-[2rem] border border-line bg-card shadow-soft"
      >
        <BuddyPhoto buddy={buddy} className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/30" />

        <div className="absolute inset-x-4 top-4 flex items-start justify-between">
          <ScoreBadge score={buddy.compatibilityScore} />
          <div
            className="flex items-center gap-2"
            onPointerDownCapture={(e) => e.stopPropagation()}
          >
            <DistanceBadge km={buddy.distanceKm} />
            {top && (
              <UserActions
                light
                userId={buddy.userId}
                name={buddy.name}
                onBlocked={onBlocked}
              />
            )}
          </div>
        </div>

        <motion.span
          style={{ opacity: likeOpacity }}
          className="absolute left-6 top-20 -rotate-12 rounded-xl border-4 border-teal px-3 py-1 font-display text-3xl font-black text-teal"
        >
          LET'S LIFT
        </motion.span>
        <motion.span
          style={{ opacity: nopeOpacity }}
          className="absolute right-6 top-20 rotate-12 rounded-xl border-4 border-rose px-3 py-1 font-display text-3xl font-black text-rose"
        >
          SKIP
        </motion.span>

        <div className="absolute inset-x-0 bottom-0 space-y-3 p-5 text-white">
          <div className="flex items-end justify-between gap-3">
            <h2 className="display-tight text-3xl font-extrabold">
              {buddy.name}
            </h2>
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/18 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">
              <Info className="size-3.5" />
              Tap for profile
            </span>
          </div>
          {buddy.bio && (
            <p className="line-clamp-2 text-sm text-white/85">{buddy.bio}</p>
          )}
          <BuddyTags buddy={buddy} tone="glass" />
        </div>
      </motion.article>
    </motion.div>
  );
}

const Skeleton = () => (
  <div
    className="absolute inset-0 animate-pulse rounded-[2rem] border border-line bg-card2"
    aria-hidden
  />
);

export default function SwipeDeck({
  buddies,
  onLike,
  onPass,
  onBlocked,
  onOpen,
  onUndo,
  canUndo,
  loading,
  onSeeFeed,
}) {
  const [forced, setForced] = useState(null);
  const stack = buddies.slice(0, 3);

  const handle = useCallback(
    (dir, buddy) => {
      setForced(null);
      if (dir === "right") onLike(buddy);
      else onPass(buddy);
    },
    [onLike, onPass],
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.("input, textarea, select")) return;
      if (e.key === "ArrowRight") setForced("right");
      if (e.key === "ArrowLeft") setForced("left");
      if (e.key === "ArrowUp" && buddies[0]) {
        e.preventDefault();
        onOpen(buddies[0]);
      }
      if ((e.key === "z" || e.key === "Z") && canUndo) onUndo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [buddies, canUndo, onOpen, onUndo]);

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="relative mx-auto aspect-[3/4.2] w-full">
        {[...stack].reverse().map((b) => (
          <SwipeCard
            key={b.userId}
            buddy={b}
            depth={stack.indexOf(b)}
            forced={forced}
            onSwipe={handle}
            onBlocked={() => onBlocked(b)}
            onOpen={onOpen}
          />
        ))}
        {!stack.length &&
          (loading ? (
            <Skeleton />
          ) : (
            <div className="absolute inset-0 grid place-items-center rounded-[2rem] border border-dashed border-line p-8 text-center">
              <div>
                <p className="display-tight text-xl font-bold">
                  That's everyone for now
                </p>
                <p className="mt-1 text-sm text-muted">
                  People you skipped aren't gone. You can still find them in the
                  Feed.
                </p>
                <button
                  onClick={onSeeFeed}
                  className="mt-5 rounded-full bg-accent px-6 py-2.5 text-sm font-bold text-accent-ink"
                >
                  Open Feed
                </button>
              </div>
            </div>
          ))}
      </div>

      <div className="mt-7 flex items-center justify-center gap-5">
        <motion.button
          whileTap={{ scale: 0.88 }}
          whileHover={{ scale: 1.06 }}
          disabled={!stack.length}
          onClick={() => setForced("left")}
          aria-label="Skip"
          className="grid size-16 place-items-center rounded-full border border-line bg-card text-rose shadow-soft disabled:opacity-40"
        >
          <X className="size-8" strokeWidth={2.6} />
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.88 }}
          whileHover={{ scale: 1.06 }}
          disabled={!canUndo}
          onClick={onUndo}
          aria-label="Undo last skip"
          title="Undo last skip (Z)"
          className="grid size-11 place-items-center rounded-full border border-line bg-card text-amber shadow-soft disabled:opacity-30"
        >
          <Undo2 className="size-5" />
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.88 }}
          whileHover={{ scale: 1.06 }}
          disabled={!stack.length}
          onClick={() => setForced("right")}
          aria-label="Send buddy request"
          className="grid size-20 place-items-center rounded-full bg-accent text-accent-ink shadow-soft disabled:opacity-40"
        >
          <Dumbbell className="size-9" strokeWidth={2.4} />
        </motion.button>
      </div>

      <p className="mt-4 hidden text-center text-xs text-muted sm:block">
        Drag the card or use ← →. Tap a card (or press ↑) for the full profile.
        Z undoes a skip.
      </p>
      {buddies.length > 0 && (
        <p className="mt-2 text-center text-xs text-muted">
          {buddies.length} {buddies.length === 1 ? "person" : "people"} in your
          deck
        </p>
      )}
    </div>
  );
}
