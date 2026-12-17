import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  Globe2,
  Heart,
  ImagePlus,
  Lock,
  MessageCircle,
  Send,
  Trash2,
} from "lucide-react";
import {
  useCreatePostMutation,
  useDeletePostMutation,
  useGetPostLikesQuery,
  useGetUserPostsQuery,
  useLikePostMutation,
  useSetPostVisibilityMutation,
  useUnlikePostMutation,
} from "@/app/api";
import { toJpegBlob } from "@/lib/image";
import { cn, errMsg, timeAgo } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { inputCls } from "@/components/ui/Field";
import Modal from "@/components/ui/Modal";
import CommentsSection from "@/components/posts/CommentsSection";
import SharePostModal from "@/components/posts/SharePostModal";

const VISIBILITY = [
  {
    value: "public",
    label: "Everyone",
    icon: Globe2,
    hint: "Anyone who visits your profile",
  },
  {
    value: "private",
    label: "Connections only",
    icon: Lock,
    hint: "Only your buddies",
  },
];

export function VisibilityPicker({ value, onChange, disabled }) {
  return (
    <div
      className="grid grid-cols-2 gap-2"
      role="radiogroup"
      aria-label="Who can see this post"
    >
      {VISIBILITY.map(({ value: v, label, icon: Icon, hint }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          disabled={disabled}
          onClick={() => onChange(v)}
          className={cn(
            "rounded-2xl border p-3 text-left transition disabled:opacity-60",
            value === v
              ? "border-accent bg-accent/10"
              : "border-line bg-card2 hover:border-accent/50",
          )}
        >
          <Icon className="mb-1 size-4.5" />
          <p className="text-sm font-bold">{label}</p>
          <p className="text-xs text-muted">{hint}</p>
        </button>
      ))}
    </div>
  );
}

function LikesList({ postId }) {
  const { data, isLoading } = useGetPostLikesQuery({ postId });
  const likes = data?.data ?? [];

  if (isLoading)
    return (
      <div className="space-y-3" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-2xl bg-card2" />
        ))}
      </div>
    );
  if (!likes.length)
    return (
      <p className="py-6 text-center text-sm text-muted">
        No likes yet. Be the first!
      </p>
    );

  return (
    <ul className="max-h-[55svh] space-y-1 overflow-y-auto" data-lenis-prevent>
      {likes.map((l) => (
        <li key={l.userId}>
          <Link
            to={`/u/${l.userId}`}
            className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-card2"
          >
            <Avatar
              name={l.name}
              src={l.profilePhoto}
              seed={l.userId}
              className="size-11"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">
                {l.isMe ? "You" : l.name}
              </span>
              <span className="block text-xs text-muted">
                {timeAgo(l.likedAt)}
              </span>
            </span>
            <Heart className="size-4 text-rose" fill="currentColor" />
          </Link>
        </li>
      ))}
      {data?.pagination?.total > likes.length && (
        <li className="py-2 text-center text-xs text-muted">
          and {data.pagination.total - likes.length} more
        </li>
      )}
    </ul>
  );
}

/** A user's photo posts with likes. `editable` (own profile) adds upload, visibility and delete. */
export default function PostsGrid({ userId, editable = false }) {
  const [limit, setLimit] = useState(12);
  const { data, isLoading, isFetching } = useGetUserPostsQuery({
    userId,
    limit,
  });
  const [createPost, { isLoading: posting }] = useCreatePostMutation();
  const [deletePost, { isLoading: deleting }] = useDeletePostMutation();
  const [setVisibility, { isLoading: changing }] =
    useSetPostVisibilityMutation();
  const [like] = useLikePostMutation();
  const [unlike] = useUnlikePostMutation();

  const [openId, setOpenId] = useState(null);
  const [likesFor, setLikesFor] = useState(null); // post id whose "liked by" list is open
  const [sharing, setSharing] = useState(false);
  const [burst, setBurst] = useState(0);
  const [draft, setDraft] = useState(null); // { blob, url }
  const [caption, setCaption] = useState("");
  const [visibility, setDraftVisibility] = useState("public");
  const fileRef = useRef(null);

  const posts = data?.data ?? [];
  const pagination = data?.pagination;
  const open = posts.find((p) => p._id === openId);

  const toggleLike = (p) =>
    (p.likedByMe ? unlike : like)({ postId: p._id, userId, limit })
      .unwrap()
      .catch((e) => toast.error(errMsg(e)));

  const doubleTapLike = (p) => {
    setBurst((n) => n + 1);
    if (!p.likedByMe) toggleLike(p);
  };

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image");
    try {
      const blob = await toJpegBlob(file, { maxEdge: 1600, quality: 0.85 });
      setDraft({ blob, url: URL.createObjectURL(blob) });
    } catch (err) {
      toast.error(errMsg(err, "Could not read that image"));
    }
  };

  const closeDraft = () => {
    if (draft) URL.revokeObjectURL(draft.url);
    setDraft(null);
    setCaption("");
    setDraftVisibility("public");
  };

  const publish = async () => {
    try {
      const file = new File([draft.blob], "post.jpg", { type: "image/jpeg" });
      await createPost({
        file,
        caption: caption.trim(),
        visibility,
        userId,
      }).unwrap();
      toast.success(
        visibility === "public"
          ? "Posted for everyone"
          : "Posted for your connections",
      );
      closeDraft();
    } catch (e) {
      toast.error(errMsg(e, "Could not post"));
    }
  };

  const remove = async () => {
    try {
      await deletePost({ postId: open._id, userId }).unwrap();
      toast.success("Post deleted");
      setOpenId(null);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <section aria-label="Posts">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="display-tight text-xl font-bold">
          Posts
          {pagination?.total ? (
            <span className="ml-2 text-sm font-semibold text-muted">
              {pagination.total}
            </span>
          ) : null}
        </h2>
        {editable && (
          <>
            <Button size="sm" onClick={() => fileRef.current?.click()}>
              <ImagePlus className="size-4" />
              Add post
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onPick}
            />
          </>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5" aria-hidden>
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              className="aspect-square animate-pulse rounded-xl bg-card2 sm:rounded-2xl"
            />
          ))}
        </div>
      ) : !posts.length ? (
        <div className="rounded-3xl border border-dashed border-line p-8 text-center text-sm text-muted">
          {editable
            ? "Share your gym progress, a PR or your workout space. Your first post shows up here."
            : "No posts to show."}
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
            {posts.map((p) => (
              <li key={p._id}>
                <button
                  onClick={() => setOpenId(p._id)}
                  className="group relative block aspect-square w-full overflow-hidden rounded-xl bg-card2 sm:rounded-2xl"
                  aria-label={p.caption || "Open post"}
                >
                  <img
                    src={p.imageUrl}
                    alt={p.caption || "Post"}
                    loading="lazy"
                    className="size-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  {(p.likeCount > 0 || p.commentCount > 0) && (
                    <span className="absolute bottom-1.5 left-1.5 flex items-center gap-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur">
                      {p.likeCount > 0 && (
                        <span className="flex items-center gap-1">
                          <Heart className="size-3" fill="currentColor" />
                          {p.likeCount}
                        </span>
                      )}
                      {p.commentCount > 0 && (
                        <span className="flex items-center gap-1">
                          <MessageCircle
                            className="size-3"
                            fill="currentColor"
                          />
                          {p.commentCount}
                        </span>
                      )}
                    </span>
                  )}
                  {editable && p.visibility === "private" && (
                    <span
                      className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/55 text-white backdrop-blur"
                      title="Connections only"
                    >
                      <Lock className="size-3" />
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {pagination?.hasNextPage && (
            <div className="mt-5 text-center">
              <Button
                variant="outline"
                size="sm"
                loading={isFetching}
                onClick={() => setLimit((l) => Math.min(l + 12, 30))}
              >
                Show more
              </Button>
            </div>
          )}
        </>
      )}

      {/* post viewer */}
      <Modal
        open={Boolean(open)}
        onClose={() => {
          if (likesFor === null && !sharing) setOpenId(null);
        }}
        title={open ? timeAgo(open.createdAt) : ""}
      >
        {open && (
          <div className="space-y-4">
            <div
              className="relative overflow-hidden rounded-2xl bg-card2"
              onDoubleClick={() => doubleTapLike(open)}
              style={{ touchAction: "manipulation" }}
            >
              <img
                src={open.imageUrl}
                alt={open.caption || "Post"}
                className="max-h-[55svh] w-full select-none object-contain"
                draggable={false}
              />
              <AnimatePresence>
                {burst > 0 && (
                  <motion.span
                    key={burst}
                    initial={{ opacity: 0.95, scale: 0.4 }}
                    animate={{ opacity: 0, scale: 1.5 }}
                    transition={{ duration: 0.8 }}
                    className="pointer-events-none absolute inset-0 grid place-items-center text-white drop-shadow-xl"
                  >
                    <Heart className="size-24" fill="currentColor" />
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-4">
              <motion.button
                whileTap={{ scale: 0.8 }}
                onClick={() => toggleLike(open)}
                aria-pressed={open.likedByMe}
                aria-label={open.likedByMe ? "Unlike" : "Like"}
                className={cn(
                  "grid size-10 place-items-center rounded-full transition",
                  open.likedByMe ? "text-rose" : "text-fg hover:bg-card2",
                )}
              >
                <Heart
                  className="size-6"
                  fill={open.likedByMe ? "currentColor" : "none"}
                />
              </motion.button>
              <button
                onClick={() => setLikesFor(open._id)}
                disabled={!open.likeCount}
                className="text-sm font-bold disabled:cursor-default disabled:font-normal disabled:text-muted"
              >
                {open.likeCount
                  ? `${open.likeCount} ${open.likeCount === 1 ? "like" : "likes"}`
                  : "No likes yet"}
              </button>
              <button
                onClick={() => setSharing(true)}
                aria-label="Send to a buddy"
                className="grid size-10 place-items-center rounded-full transition hover:bg-card2"
              >
                <Send className="size-5" />
              </button>
              {editable && (
                <span className="ml-auto flex items-center gap-1 rounded-full bg-card2 px-2.5 py-1 text-xs font-semibold text-muted">
                  {open.visibility === "private" ? (
                    <>
                      <Lock className="size-3" />
                      Connections
                    </>
                  ) : (
                    <>
                      <Globe2 className="size-3" />
                      Everyone
                    </>
                  )}
                </span>
              )}
            </div>

            {open.caption && <p className="text-sm">{open.caption}</p>}

            <div className="space-y-2 border-t border-line pt-4">
              <h4 className="flex items-center gap-2 text-sm font-bold">
                <MessageCircle className="size-4" />
                Comments
                {open.commentCount > 0 && (
                  <span className="text-muted">{open.commentCount}</span>
                )}
              </h4>
              <CommentsSection postId={open._id} />
            </div>
            {editable && (
              <div className="space-y-3 border-t border-line pt-4">
                <VisibilityPicker
                  value={open.visibility}
                  disabled={changing}
                  onChange={(v) =>
                    v !== open.visibility &&
                    setVisibility({ postId: open._id, visibility: v, userId })
                      .unwrap()
                      .then(() =>
                        toast.success(
                          v === "public"
                            ? "Now visible to everyone"
                            : "Now only for your connections",
                        ),
                      )
                      .catch((e) => toast.error(errMsg(e)))
                  }
                />
                <Button
                  variant="danger"
                  size="sm"
                  loading={deleting}
                  onClick={remove}
                >
                  <Trash2 className="size-4" />
                  Delete post
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
      {open && (
        <SharePostModal
          post={open}
          open={sharing}
          onClose={() => setSharing(false)}
        />
      )}
      {/* who liked */}
      <Modal
        open={likesFor !== null}
        onClose={() => setLikesFor(null)}
        title="Liked by"
      >
        {likesFor && <LikesList postId={likesFor} />}
      </Modal>

      {/* new post */}
      <Modal open={Boolean(draft)} onClose={closeDraft} title="New post">
        {draft && (
          <div className="space-y-4">
            <img
              src={draft.url}
              alt="Preview"
              className="max-h-72 w-full rounded-2xl object-cover"
            />
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={300}
              rows={3}
              placeholder="Write a caption (optional)"
              className={inputCls}
              aria-label="Caption"
            />
            <div>
              <p className="mb-2 text-sm font-semibold">Who can see this?</p>
              <VisibilityPicker
                value={visibility}
                onChange={setDraftVisibility}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={closeDraft}>
                Cancel
              </Button>
              <Button loading={posting} onClick={publish}>
                Post
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
