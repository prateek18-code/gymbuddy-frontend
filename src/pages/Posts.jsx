import { useState } from "react";
import { Newspaper } from "lucide-react";
import { useGetPostFeedQuery } from "@/app/apiExtra";
import { cn, errMsg } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { Empty, PageTitle, Spinner } from "@/components/ui/States";
import PostCard from "@/components/posts/PostCard";
import PostComposer from "@/components/posts/PostComposer";

const TABS = [
  { id: "connections", label: "Buddies" },
  { id: "everyone", label: "Everyone" },
];

// One page of the feed. Pages are stacked, so "Load more" just mounts the next one.
function FeedPage({ scope, page, isLast, onMore }) {
  const { data, isLoading, isFetching, isError, error, refetch } = useGetPostFeedQuery({ scope, page }, { refetchOnMountOrArgChange: true });
  const posts = data?.data ?? [];

  if (isLoading) return page === 1 ? <Spinner /> : null;
  if (isError) return <Empty icon={Newspaper} title="Couldn't load posts" text={errMsg(error)} action={{ onClick: refetch, label: "Try again" }} />;

  if (page === 1 && !posts.length) {
    return scope === "connections" ? (
      <Empty icon={Newspaper} title="No posts from your buddies yet"
        text="When your buddies post, you'll see it here. Check the Everyone tab or share your own first post."
        action={{ to: "/discover", label: "Find buddies" }} />
    ) : (
      <Empty icon={Newspaper} title="Nothing here yet" text="Be the first to share a workout photo." />
    );
  }

  return (
    <>
      {posts.map((p) => <PostCard key={p._id} post={p} />)}
      {isLast && data?.pagination?.hasNextPage && (
        <div className="text-center"><Button variant="outline" loading={isFetching} onClick={onMore}>Load more</Button></div>
      )}
    </>
  );
}

export default function Posts() {
  const [scope, setScope] = useState("connections");
  const [pages, setPages] = useState(1);

  const change = (id) => { setScope(id); setPages(1); };

  return (
    <>
      <PageTitle title="Posts" sub="Photos from your buddies and the gym community." right={<PostComposer />} />

      <div className="mb-5 inline-flex rounded-full border border-line bg-card p-1" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={scope === t.id} onClick={() => change(t.id)}
            className={cn("rounded-full px-5 py-2 text-sm font-semibold transition", scope === t.id ? "bg-accent text-accent-ink" : "text-muted hover:text-fg")}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-xl space-y-5">
        {Array.from({ length: pages }, (_, i) => (
          <FeedPage key={`${scope}-${i + 1}`} scope={scope} page={i + 1} isLast={i + 1 === pages} onMore={() => setPages((n) => n + 1)} />
        ))}
      </div>
    </>
  );
}