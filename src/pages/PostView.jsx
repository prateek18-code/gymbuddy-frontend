import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useGetPostQuery } from "@/app/apiExtra";
import { errMsg } from "@/lib/utils";
import { Spinner } from "@/components/ui/States";
import PostCard from "@/components/posts/PostCard";

/** /p/:postId — one post with its comments (opened from shared post cards and comment alerts). */
export default function PostView() {
  const { postId } = useParams();
  const { data, isLoading, isError, error } = useGetPostQuery(postId);

  return (
    <div className="mx-auto max-w-xl">
      <Link to="/posts" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg"><ArrowLeft className="size-4" />Posts</Link>
      {isLoading ? <Spinner /> : isError ? (
        <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center">
          <p className="display-tight text-xl font-bold">This post isn't available</p>
          <p className="mt-1 text-sm text-muted">{errMsg(error, "It may have been deleted or is only for the author's buddies.")}</p>
        </div>
      ) : <PostCard post={data} defaultOpenComments />}
    </div>
  );
}