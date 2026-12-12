import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Eye, X, Zap } from "lucide-react";
import { API_URL, refreshSession } from "@/app/api";
import { avatarGradient, cn, timeAgo } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";

const SHOW_MS = 7000;

/**
 * Opens an instant. The server records the view and returns the photo in one atomic step, so this
 * is the only time it can be fetched: a second call (refresh, another tab, another device) gets 410.
 */
async function fetchInstantOnce(id) {
  const open = () => fetch(`${API_URL}/instants/${id}/open`, { method: "POST", credentials: "include" });
  let res = await open();
  if (res.status === 401 && (await refreshSession())) res = await open(); // 401 happens before anything is used up

  if (!res.ok) {
    let message = "This instant is gone";
    try { message = (await res.json()).message || message; } catch { /* not json */ }
    throw new Error(message);
  }
  return res.blob();
}

/** items: [{ user, instant }] in the order they should be watched. Nothing is fetched until the viewer taps "Open". */
export default function InstantViewer({ items, startIndex = 0, onClose }) {
  const [i, setI] = useState(startIndex);
  const [phase, setPhase] = useState("gate"); // gate → loading → show | gone
  const [imgUrl, setImgUrl] = useState(null);
  const [message, setMessage] = useState("");
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const urlRef = useRef(null);
  const elapsed = useRef(0);
  const pressStart = useRef(0);

  const item = items[i];

  const releaseImage = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setImgUrl(null);
  }, []);

  useEffect(() => releaseImage, [releaseImage]);

  const next = useCallback(() => {
    releaseImage();
    elapsed.current = 0;
    setProgress(0);
    setPaused(false);
    if (i < items.length - 1) { setI(i + 1); setPhase("gate"); }
    else onClose();
  }, [i, items.length, onClose, releaseImage]);

  const open = async () => {
    setPhase("loading");
    try {
      const blob = await fetchInstantOnce(item.instant._id);
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      elapsed.current = 0;
      setImgUrl(url);
      setPhase("show");
    } catch (e) {
      setMessage(e.message);
      setPhase("gone");
    }
  };

  // countdown while the photo is on screen
  useEffect(() => {
    if (phase !== "show" || paused) return;
    let raf;
    let last = performance.now();
    const tick = (now) => {
      elapsed.current += now - last;
      last = now;
      const p = Math.min(1, elapsed.current / SHOW_MS);
      setProgress(p);
      if (p >= 1) { next(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, paused, next]);

  useEffect(() => {
    window.__lenis?.stop();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && phase === "show") next();
      else if ((e.ctrlKey || e.metaKey) && ["s", "p"].includes(e.key.toLowerCase())) e.preventDefault();
    };
    const onHide = () => document.hidden && setPaused(true);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onHide);
      window.__lenis?.start();
    };
  }, [next, onClose, phase]);

  if (!item) return null;
  const { user, instant } = item;

  const onPointerDown = () => { pressStart.current = Date.now(); setPaused(true); };
  const onPointerUp = () => {
    setPaused(false);
    if (Date.now() - pressStart.current < 250) next(); // a tap skips, a hold just pauses
  };

  return (
    <motion.div className="instant-viewer fixed inset-0 z-[95] flex select-none items-center justify-center bg-black"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="dialog" aria-modal="true" aria-label={`Instant from ${user.name}`}
      onContextMenu={(e) => e.preventDefault()} style={{ WebkitTouchCallout: "none" }}>
      <div className="relative aspect-[3/4] overflow-hidden bg-neutral-900 sm:rounded-3xl" style={{ width: "min(100%, 28rem, calc(100svh * 0.75))", maxHeight: "100svh" }}>

        {phase === "show" && imgUrl && (
          <>
            <img src={imgUrl} alt="" draggable={false} className="pointer-events-none size-full select-none object-cover" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />
            {instant.caption && <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-6 pt-16 text-center text-base font-semibold text-white">{instant.caption}</p>}
            <div className="absolute inset-0 top-20 touch-none" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => setPaused(false)} />
            <div className="pointer-events-none absolute inset-x-3 top-3 h-0.5 overflow-hidden rounded-full bg-white/30" aria-hidden>
              <span className="block h-full bg-white" style={{ width: `${progress * 100}%` }} />
            </div>
          </>
        )}

        {(phase === "gate" || phase === "loading") && (
          <div className="absolute inset-0 grid place-items-center p-8 text-center text-white" style={{ background: avatarGradient(user._id) }}>
            <div className="absolute inset-0 bg-black/45 backdrop-blur-xl" />
            <div className="relative">
              <Avatar name={user.name} src={user.profilePhoto} seed={user._id} className="mx-auto size-24 text-3xl ring-4 ring-white/30" />
              <p className="display-tight mt-5 text-2xl font-extrabold">{user.name.split(" ")[0]} sent you an instant</p>
              <p className="mt-1 text-sm text-white/75">{timeAgo(instant.createdAt)}</p>
              <p className="mx-auto mt-5 flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold"><Eye className="size-3.5" />You can only open it once</p>
              <Button className="mt-6 w-full max-w-xs" size="lg" loading={phase === "loading"} onClick={open}><Zap className="size-5" />Tap to open</Button>
              <button onClick={onClose} className="mt-3 text-sm font-semibold text-white/70 hover:text-white">Not now</button>
            </div>
          </div>
        )}

        {phase === "gone" && (
          <div className="absolute inset-0 grid place-items-center p-8 text-center text-white">
            <div>
              <p className="font-display text-xl font-bold">{message}</p>
              <Button variant="glass" className="mt-5" onClick={next}>Continue</Button>
            </div>
          </div>
        )}

        <div className="absolute inset-x-3 top-3 flex items-center gap-3 pt-3 text-white">
          {phase === "show" && (
            <>
              <Avatar name={user.name} src={user.profilePhoto} seed={user._id} className="size-9" />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-bold">{user.name}</p>
                <p className="text-xs text-white/70">{timeAgo(instant.createdAt)}{items.length > 1 ? ` · ${i + 1} of ${items.length}` : ""}</p>
              </div>
            </>
          )}
          {phase !== "show" && <span className="flex-1" />}
          <button onClick={onClose} aria-label="Close" className={cn("grid size-9 place-items-center rounded-full bg-white/15 backdrop-blur")}><X className="size-5" /></button>
        </div>
      </div>
    </motion.div>
  );
}
