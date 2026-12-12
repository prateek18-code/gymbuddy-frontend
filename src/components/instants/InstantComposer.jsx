import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { Camera, Eye, Globe2, RefreshCcw, Send, Users, X } from "lucide-react";
import { useCreateInstantMutation } from "@/app/api";
import { captureCover } from "@/lib/image";
import { FILTERS, STICKERS, bakeInstant, colorCss, getFilter, getSticker, layerStyle } from "@/lib/instantFilters";
import { cn, errMsg } from "@/lib/utils";
import Button from "@/components/ui/Button";

const AUDIENCES = [
  { value: "connections", label: "Connections", icon: Users, hint: "Only your buddies" },
  { value: "everyone", label: "Everyone", icon: Globe2, hint: "People in your city" },
];

/** The 3:4 photo area. Filters are CSS here and the same numbers are baked into the file on send. */
function Stage({ filter, sticker, className, style, children }) {
  return (
    <div className={cn("relative isolate aspect-[3/4] overflow-hidden rounded-3xl bg-neutral-900", className)} style={{ containerType: "inline-size", ...style }}>
      {children}
      {filter.layers.map((layer, i) => (
        <div key={i} aria-hidden className="pointer-events-none absolute inset-0" style={layerStyle(layer)} />
      ))}
      {sticker.text && (
        <div className="pointer-events-none absolute left-1/2 whitespace-nowrap font-extrabold text-neutral-900"
          style={{ top: "84%", transform: "translate(-50%,-50%)", fontSize: "5.5cqw", lineHeight: 1.2, padding: "0.4em 0.75em", borderRadius: 999, background: "rgba(255,255,255,0.92)", fontFamily: "Archivo, system-ui, sans-serif" }}>
          {sticker.text}
        </div>
      )}
    </div>
  );
}

function FilterBar({ value, onChange }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.querySelector(`[data-filter="${value}"]`)?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [value]);

  return (
    <div ref={ref} role="listbox" aria-label="Filters" className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 py-1">
      {FILTERS.map((f) => (
        <button key={f.id} role="option" aria-selected={value === f.id} data-filter={f.id} onClick={() => onChange(f.id)} className="shrink-0 text-center">
          <span className={cn("grid size-14 place-items-center rounded-full border-2 text-2xl transition", value === f.id ? "scale-110 border-accent bg-accent/25" : "border-white/20 bg-white/10")}>{f.emoji}</span>
          <span className={cn("mt-1 block text-[11px] font-semibold", value === f.id ? "text-white" : "text-white/60")}>{f.name}</span>
        </button>
      ))}
    </div>
  );
}

/** Camera-first composer: take the photo, pick a filter, choose who gets it. It can only be opened once. */
export default function InstantComposer({ open, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileRef = useRef(null);
  const [facing, setFacing] = useState("user");
  const [cameraError, setCameraError] = useState(null);
  const [raw, setRaw] = useState(null); // { blob, url } – unfiltered 3:4 photo
  const [filterId, setFilterId] = useState("normal");
  const [stickerId, setStickerId] = useState("none");
  const [flash, setFlash] = useState(null);
  const [caption, setCaption] = useState("");
  const [audience, setAudience] = useState("connections");
  const [sending, setSending] = useState(false);
  const [createInstant] = useCreateInstantMutation();

  const filter = getFilter(filterId);
  const sticker = getSticker(stickerId);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) return setCameraError("unsupported");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      setCameraError(null);
    } catch (e) {
      setCameraError(e.name === "NotAllowedError" ? "denied" : "unavailable");
    }
  }, [facing, stopCamera]);

  useEffect(() => {
    if (!open || raw) return;
    startCamera();
    return stopCamera;
  }, [open, raw, startCamera, stopCamera]);

  const discardPhoto = () => { if (raw) URL.revokeObjectURL(raw.url); setRaw(null); };
  const close = () => {
    discardPhoto(); stopCamera();
    setCaption(""); setFilterId("normal"); setStickerId("none"); setAudience("connections");
    onClose();
  };

  // keep the latest close() for the Escape key without re-binding the listener every render
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; });

  useEffect(() => {
    if (!open) return;
    window.__lenis?.stop();
    const onKey = (e) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); window.__lenis?.start(); };
  }, [open]);

  // brief filter name in the middle of the photo, like Snapchat
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    setFlash(getFilter(filterId).name);
    const t = setTimeout(() => setFlash(null), 900);
    return () => clearTimeout(t);
  }, [filterId]);

  const cycle = (dir) => {
    const i = FILTERS.findIndex((f) => f.id === filterId);
    setFilterId(FILTERS[(i + dir + FILTERS.length) % FILTERS.length].id);
  };
  const onPanEnd = (_, info) => {
    if (Math.abs(info.offset.x) > 50 && Math.abs(info.offset.x) > Math.abs(info.offset.y) * 1.2) cycle(info.offset.x < 0 ? 1 : -1);
  };

  const setPhoto = (blob) => { stopCamera(); setRaw({ blob, url: URL.createObjectURL(blob) }); };

  const capture = async () => {
    try { setPhoto(await captureCover(videoRef.current, { mirror: facing === "user" })); }
    catch (e) { toast.error(errMsg(e)); }
  };

  // Fallback without getUserMedia: the capture attribute opens the camera app on phones
  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try { setPhoto(await captureCover(file)); } catch (err) { toast.error(errMsg(err)); }
  };

  const send = async () => {
    setSending(true);
    try {
      const blob = await bakeInstant(raw.blob, { filterId, stickerId });
      await createInstant({ blob, audience, caption: caption.trim() }).unwrap();
      toast.success(audience === "everyone" ? "Instant sent to people in your city" : "Instant sent to your connections", { icon: "⚡" });
      close();
    } catch (e) { toast.error(errMsg(e, "Could not send the instant")); }
    finally { setSending(false); }
  };

  const filterStyle = { filter: colorCss(filter.color) };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] overflow-y-auto bg-black text-white" role="dialog" aria-modal="true" aria-label="New instant" data-lenis-prevent
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="mx-auto flex min-h-svh w-full max-w-md flex-col">
            <header className="sticky top-0 z-20 flex items-center justify-between bg-black/70 p-3 backdrop-blur sm:p-4">
              <button onClick={close} aria-label="Close" className="grid size-10 place-items-center rounded-full bg-white/12"><X className="size-5" /></button>
              <p className="text-sm font-semibold">{raw ? "Send instant" : "New instant"}</p>
              <span className="flex w-10 justify-end text-white/60"><Eye className="size-4.5" aria-hidden /></span>
            </header>

            {!raw ? (
              <>
                <div className="flex min-h-0 flex-1 items-center justify-center px-4">
                  <motion.div onPanEnd={onPanEnd} style={{ touchAction: "pan-y", width: "min(100%, calc((100svh - 17rem) * 0.75))" }}>
                    <Stage filter={filter} sticker={sticker}>
                      {cameraError ? (
                        <div className="absolute inset-0 grid place-items-center p-6 text-center">
                          <div>
                            <Camera className="mx-auto mb-3 size-10 text-white/60" />
                            <p className="font-semibold">{cameraError === "denied" ? "Camera access is blocked" : "Camera isn't available here"}</p>
                            <p className="mt-1 text-sm text-white/65">{cameraError === "denied" ? "Allow the camera in your browser's site settings, or use your phone's camera." : "Use your device camera instead."}</p>
                            <Button className="mt-4" size="sm" onClick={() => fileRef.current?.click()}>Open camera</Button>
                          </div>
                        </div>
                      ) : (
                        <video ref={videoRef} playsInline muted style={filterStyle} className={cn("absolute inset-0 size-full object-cover", facing === "user" && "-scale-x-100")} />
                      )}
                      <AnimatePresence>
                        {flash && <motion.p key={flash} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                          className="pointer-events-none absolute inset-0 grid place-items-center font-display text-4xl font-black drop-shadow-lg">{flash}</motion.p>}
                      </AnimatePresence>
                    </Stage>
                  </motion.div>
                  <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
                </div>

                <footer className="space-y-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <FilterBar value={filterId} onChange={setFilterId} />
                  <div className="flex items-center justify-center gap-8">
                    <span className="size-12" />
                    <button onClick={capture} disabled={Boolean(cameraError)} aria-label="Take photo"
                      className="grid size-20 place-items-center rounded-full border-4 border-white transition active:scale-90 disabled:opacity-30"><span className="size-14 rounded-full bg-white" /></button>
                    <button onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))} aria-label="Flip camera"
                      className="grid size-12 place-items-center rounded-full bg-white/12"><RefreshCcw className="size-5" /></button>
                  </div>
                  <p className="text-center text-xs text-white/50">Swipe the photo left or right to change filters</p>
                </footer>
              </>
            ) : (
              <div className="flex-1 space-y-4 px-4 pb-6">
                <motion.div onPanEnd={onPanEnd} className="mx-auto" style={{ touchAction: "pan-y", width: "min(100%, calc(48svh * 0.75))" }}>
                  <Stage filter={filter} sticker={sticker}>
                    <img src={raw.url} alt="Your instant" draggable={false} style={filterStyle} className="absolute inset-0 size-full select-none object-cover" />
                    <AnimatePresence>
                      {flash && <motion.p key={flash} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                        className="pointer-events-none absolute inset-0 grid place-items-center font-display text-4xl font-black drop-shadow-lg">{flash}</motion.p>}
                    </AnimatePresence>
                  </Stage>
                </motion.div>

                <FilterBar value={filterId} onChange={setFilterId} />

                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Who can open this instant">
                  {AUDIENCES.map(({ value, label, icon: Icon, hint }) => (
                    <button key={value} role="radio" aria-checked={audience === value} onClick={() => setAudience(value)}
                      className={cn("rounded-2xl border p-3 text-left transition", audience === value ? "border-accent bg-accent/20" : "border-white/15 bg-white/5")}>
                      <Icon className="mb-1 size-4.5" /><p className="text-sm font-bold">{label}</p><p className="text-xs text-white/60">{hint}</p>
                    </button>
                  ))}
                </div>

                <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="listbox" aria-label="Stickers">
                  {STICKERS.map((s) => (
                    <button key={s.id} role="option" aria-selected={stickerId === s.id} onClick={() => setStickerId(s.id)}
                      className={cn("shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition", stickerId === s.id ? "border-accent bg-accent text-accent-ink" : "border-white/20 bg-white/8")}>
                      {s.text || s.label}
                    </button>
                  ))}
                </div>

                <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={100} placeholder="Add a caption (optional)" aria-label="Caption"
                  className="w-full rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm outline-none placeholder:text-white/50 focus:border-accent" />

                <div className="sticky bottom-0 -mx-4 space-y-2 bg-gradient-to-t from-black via-black/90 to-transparent px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-4">
                  <div className="flex gap-3">
                    <Button variant="glass" className="flex-1" onClick={discardPhoto}>Retake</Button>
                    <Button className="flex-[1.4]" loading={sending} onClick={send}><Send className="size-4.5" />Send instant</Button>
                  </div>
                  <p className="text-center text-xs text-white/50">Each person can open it once. Then it's gone.</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
