import { Link } from "react-router-dom";
import { Check, CheckCheck, Images } from "lucide-react";
import { cn, formatTime } from "@/lib/utils";

const Ticks = ({ status }) =>
  status === "sent" ? <Check className="size-3.5 opacity-70" />
    : <CheckCheck className={cn("size-3.5", status === "read" ? "text-teal" : "opacity-70")} />;

const Time = ({ m, mine, showStatus }) => (
  <p className={cn("mt-1 flex items-center justify-end gap-1 text-[10px]", mine ? "opacity-75" : "text-muted")}>
    {formatTime(m.createdAt)}{mine && showStatus && <Ticks status={m.status} />}
  </p>
);

/** One chat message: text, sticker, GIF or a shared post card. `group` shows the sender's name. */
export default function MessageBubble({ m, mine, group }) {
  const name = group && !mine ? (
    <p className="mb-0.5 text-[11px] font-bold text-accent">{m.senderName || "Member"}</p>
  ) : null;

  if (m.kind === "sticker") {
    return (
      <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
        <div className="px-1">
          {name}
          <p className="text-6xl leading-none">{m.content}</p>
          <p className={cn("mt-1 text-[10px] text-muted", mine && "text-right")}>{formatTime(m.createdAt)}</p>
        </div>
      </div>
    );
  }

  const bubble = cn("max-w-[78%] overflow-hidden rounded-2xl text-sm", mine ? "rounded-br-md bg-accent text-accent-ink" : "rounded-bl-md bg-card2");

  if (m.kind === "gif" && m.attachment?.url) {
    return (
      <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
        <div className={cn(bubble, "p-1.5")}>
          {name && <div className="px-2 pt-1">{name}</div>}
          <img src={m.attachment.url} alt={m.attachment.title || "GIF"} loading="lazy" className="max-h-60 rounded-xl" />
          <div className="px-2 pb-1"><Time m={m} mine={mine} showStatus={!group} /></div>
        </div>
      </div>
    );
  }

  if (m.kind === "post" && m.attachment) {
    const a = m.attachment;
    return (
      <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
        <div className={cn(bubble, "w-64 p-1.5")}>
          {name && <div className="px-2 pt-1">{name}</div>}
          <Link to={`/p/${a.postId}`} className={cn("block overflow-hidden rounded-xl", mine ? "bg-black/10" : "bg-card")}>
            {a.imageUrl
              ? <img src={a.imageUrl} alt={a.caption || "Shared post"} loading="lazy" className="aspect-square w-full object-cover" />
              : <span className="grid aspect-square place-items-center"><Images className="size-8 opacity-60" /></span>}
            <span className="block p-2.5">
              <span className="block text-xs font-bold">{a.ownerName || "Post"}</span>
              {a.caption && <span className="mt-0.5 line-clamp-2 block text-xs opacity-80">{a.caption}</span>}
            </span>
          </Link>
          {m.content && <p className="whitespace-pre-wrap break-words px-2 pt-2">{m.content}</p>}
          <div className="px-2 pb-1"><Time m={m} mine={mine} showStatus={!group} /></div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div className={cn(bubble, "px-4 py-2.5")}>
        {name}
        <p className="whitespace-pre-wrap break-words">{m.content}</p>
        <Time m={m} mine={mine} showStatus={!group} />
      </div>
    </div>
  );
}