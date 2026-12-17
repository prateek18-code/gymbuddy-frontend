import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { Globe2, Heart, Lock, MessageCircle, Send } from "lucide-react";
import { useLikePostMutation, useUnlikePostMutation } from "@/app/api";
import { cn, errMsg, timeAgo } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import CommentsSection from "./CommentsSection";
import SharePostModal from "./SharePostModal";

/** A post in the Posts feed: author, photo, like / comment / share. */
export default function PostCard({ post, defaultOpenComments = false }) {
  const [like] = useLikePostMutation();
  const [unlike] = useUnlikePostMutation();
  const [liked, setLiked] = useState(post.likedByMe);
  const [likes, setLikes] = useState(post.likeCount);
  const [comments, setComments] = useState(defaultOpenComments);
  const [share, setShare] = useState(false);
  const [burst, setBurst] = useState(0);

  // the feed refetches after comments etc.: follow the server's numbers
  useEffect(() => { setLiked(post.likedByMe); setLikes(post.likeCount); }, [post.likedByMe, post.likeCount]);

  const toggleLike = async () => {
    const next = !liked;
    setLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    try {
      const res = await (next ? like : unlike)({ postId: post._id }).unwrap();
      setLiked(res.data.liked);
      setLikes(res.data.likeCount);
    } catch (e) {
      setLiked(!next);
      setLikes((n) => Math.max(0, n + (next ? -1 : 1)));
      toast.error(errMsg(e));
    }
  };

  const doubleTap = () => { setBurst((n) => n + 1); if (!liked) toggleLike(); };

  return (
    <article className="overflow-hidden rounded-3xl border border-line bg-card">
      <header className="flex items-center gap-3 p-3.5">
        <Link to={`/u/${post.author._id}`}><Avatar name={post.author.name} src={post.author.profilePhoto} seed={post.author._id} className="size-10" /></Link>
        <div className="min-w-0 flex-1">
          <Link to={`/u/${post.author._id}`} className="block truncate text-sm font-bold hover:underline">{post.author.name}</Link>
          <p className="flex items-center gap-1 text-xs text-muted">
            {timeAgo(post.createdAt)}
            {post.visibility === "private" ? <Lock className="size-3" aria-label="Connections only" /> : <Globe2 className="size-3" aria-label="Everyone" />}
          </p>
        </div>
      </header>

      <div className="relative bg-card2" onDoubleClick={doubleTap} style={{ touchAction: "manipulation" }}>
        <img src={post.imageUrl} alt={post.caption || `Post by ${post.author.name}`} loading="lazy" draggable={false} className="max-h-[70svh] w-full select-none object-contain" />
        <AnimatePresence>
          {burst > 0 && (
            <motion.span key={burst} initial={{ opacity: 0.95, scale: 0.4 }} animate={{ opacity: 0, scale: 1.5 }} transition={{ duration: 0.8 }}
              className="pointer-events-none absolute inset-0 grid place-items-center text-white drop-shadow-xl"><Heart className="size-24" fill="currentColor" /></motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-2 p-3.5">
        <div className="flex items-center gap-1">
          <motion.button whileTap={{ scale: 0.8 }} onClick={toggleLike} aria-pressed={liked} aria-label={liked ? "Unlike" : "Like"}
            className={cn("flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-bold transition", liked ? "text-rose" : "hover:bg-card2")}>
            <Heart className="size-6" fill={liked ? "currentColor" : "none"} />{likes > 0 && likes}
          </motion.button>
          <button onClick={() => setComments((c) => !c)} aria-expanded={comments} aria-label="Comments"
            className="flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-bold transition hover:bg-card2">
            <MessageCircle className="size-6" />{post.commentCount > 0 && post.commentCount}
          </button>
          <button onClick={() => setShare(true)} aria-label="Send to a buddy" className="grid size-10 place-items-center rounded-full transition hover:bg-card2"><Send className="size-5.5" /></button>
        </div>

        {post.caption && (
          <p className="text-sm"><Link to={`/u/${post.author._id}`} className="mr-1.5 font-bold hover:underline">{post.author.name}</Link>{post.caption}</p>
        )}

        {!comments && post.commentCount > 0 && (
          <button onClick={() => setComments(true)} className="text-sm text-muted hover:text-fg">View {post.commentCount === 1 ? "1 comment" : `all ${post.commentCount} comments`}</button>
        )}

        {comments && <div className="border-t border-line pt-3"><CommentsSection postId={post._id} /></div>}
      </div>

      <SharePostModal post={post} open={share} onClose={() => setShare(false)} />
    </article>
  );
}