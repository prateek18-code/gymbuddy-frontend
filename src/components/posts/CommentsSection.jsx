import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { SendHorizontal, Trash2 } from "lucide-react";
import { useAddCommentMutation, useDeleteCommentMutation, useGetCommentsQuery } from "@/app/apiExtra";
import { errMsg, timeAgo } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";

/** Comments of one post: list (oldest first), add and delete (own comments, or any on your own post). */
export default function CommentsSection({ postId, autoFocus = false }) {
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching } = useGetCommentsQuery({ postId, page: 1, limit: page * 20 });
  const [addComment, { isLoading: sending }] = useAddCommentMutation();
  const [deleteComment] = useDeleteCommentMutation();
  const [text, setText] = useState("");

  const comments = data?.data ?? [];

  const submit = async (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    try {
      await addComment({ postId, text: value }).unwrap();
      setText("");
    } catch (err) { toast.error(errMsg(err, "Could not post your comment")); }
  };

  const remove = (c) => deleteComment({ postId, commentId: c._id }).unwrap().catch((e) => toast.error(errMsg(e)));

  return (
    <div className="space-y-3">
      {isLoading ? (
        <div className="space-y-2" aria-hidden>{[0, 1].map((i) => <div key={i} className="h-10 animate-pulse rounded-2xl bg-card2" />)}</div>
      ) : !comments.length ? (
        <p className="py-2 text-sm text-muted">No comments yet. Start the conversation.</p>
      ) : (
        <ul className="max-h-72 space-y-3 overflow-y-auto pr-1" data-lenis-prevent>
          {comments.map((c) => (
            <li key={c._id} className="flex gap-2.5">
              <Link to={`/u/${c.user._id}`} className="shrink-0"><Avatar name={c.user.name} src={c.user.profilePhoto} seed={c.user._id} className="size-8" /></Link>
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <Link to={`/u/${c.user._id}`} className="mr-1.5 font-bold hover:underline">{c.mine ? "You" : c.user.name}</Link>
                  <span className="whitespace-pre-wrap break-words">{c.text}</span>
                </p>
                <p className="text-[11px] text-muted">{timeAgo(c.createdAt)}</p>
              </div>
              {c.canDelete && (
                <button onClick={() => remove(c)} aria-label="Delete comment" className="grid size-7 shrink-0 place-items-center rounded-full text-muted hover:bg-rose/10 hover:text-rose"><Trash2 className="size-3.5" /></button>
              )}
            </li>
          ))}
        </ul>
      )}

      {data?.pagination?.hasNextPage && (
        <button onClick={() => setPage((p) => p + 1)} disabled={isFetching} className="text-xs font-semibold text-accent hover:underline">Show more comments</button>
      )}

      <form onSubmit={submit} className="flex items-center gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} autoFocus={autoFocus} placeholder="Add a comment" aria-label="Add a comment"
          className="h-10 min-w-0 flex-1 rounded-full border border-line bg-bg px-4 text-sm outline-none focus:border-accent" />
        <button type="submit" disabled={!text.trim() || sending} aria-label="Post comment"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink transition disabled:opacity-40"><SendHorizontal className="size-4" /></button>
      </form>
    </div>
  );
}