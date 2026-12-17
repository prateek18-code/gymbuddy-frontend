import { useState } from "react";
import { Search } from "lucide-react";
import { useSearchGifsQuery } from "@/app/apiExtra";
import { EMOJI_GROUPS, STICKERS } from "@/lib/emojis";
import { cn, errMsg } from "@/lib/utils";
import { Spinner } from "@/components/ui/States";

const TABS = [
  { id: "emoji", label: "Emoji" },
  { id: "stickers", label: "Stickers" },
  { id: "gifs", label: "GIFs" },
];

function GifGrid({ onPick }) {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const { data, isFetching, error } = useSearchGifsQuery({ q: term, type: "gifs" });
  const items = data?.items ?? [];

  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); }} className="relative mb-2">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search GIFs" aria-label="Search GIFs"
          className="h-10 w-full rounded-full border border-line bg-bg pl-9 pr-4 text-sm outline-none focus:border-accent" />
      </form>

      <div className="h-56 overflow-y-auto" data-lenis-prevent>
        {isFetching && !items.length ? <Spinner /> : error ? (
          <p className="p-6 text-center text-sm text-muted">{errMsg(error, "GIFs are not available right now")}</p>
        ) : !items.length ? (
          <p className="p-6 text-center text-sm text-muted">No GIFs found.</p>
        ) : (
          <ul className="columns-2 gap-2">
            {items.map((g) => (
              <li key={g.id} className="mb-2 break-inside-avoid">
                <button type="button" onClick={() => onPick(g)} className="block w-full overflow-hidden rounded-xl bg-card2">
                  <img src={g.previewUrl} alt={g.title || "GIF"} loading="lazy" className="w-full" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-1 text-right text-[10px] text-muted">Powered by GIPHY</p>
    </div>
  );
}

/** Emoji, stickers and GIFs. onEmoji(text) types into the box; onSticker(emoji) / onGif(gif) send right away. */
export default function ChatPicker({ onEmoji, onSticker, onGif }) {
  const [tab, setTab] = useState("emoji");
  const [group, setGroup] = useState(EMOJI_GROUPS[0].id);
  const current = EMOJI_GROUPS.find((g) => g.id === group);

  return (
    <div className="border-t border-line bg-card p-3">
      <div className="mb-2 flex gap-1" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={cn("rounded-full px-3.5 py-1.5 text-xs font-bold transition", tab === t.id ? "bg-accent text-accent-ink" : "text-muted hover:bg-card2")}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "emoji" && (
        <div>
          <div className="mb-2 flex gap-1">
            {EMOJI_GROUPS.map((g) => (
              <button key={g.id} type="button" onClick={() => setGroup(g.id)} aria-label={g.name}
                className={cn("grid size-9 place-items-center rounded-xl text-lg", group === g.id ? "bg-card2" : "hover:bg-card2/60")}>{g.label}</button>
            ))}
          </div>
          <ul className="grid h-44 grid-cols-8 content-start gap-0.5 overflow-y-auto" data-lenis-prevent>
            {current.items.map((e) => (
              <li key={e}><button type="button" onClick={() => onEmoji(e)} className="grid size-9 w-full place-items-center rounded-lg text-xl hover:bg-card2">{e}</button></li>
            ))}
          </ul>
        </div>
      )}

      {tab === "stickers" && (
        <ul className="grid h-52 grid-cols-4 content-start gap-1 overflow-y-auto sm:grid-cols-6" data-lenis-prevent>
          {STICKERS.map((s) => (
            <li key={s}><button type="button" onClick={() => onSticker(s)} className="grid aspect-square w-full place-items-center rounded-2xl text-4xl transition hover:scale-110 hover:bg-card2">{s}</button></li>
          ))}
        </ul>
      )}

      {tab === "gifs" && <GifGrid onPick={onGif} />}
    </div>
  );
}