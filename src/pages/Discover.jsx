import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { Compass, Layers, LayoutGrid, RefreshCw } from "lucide-react";
import {
  useLazyDiscoverQuery,
  usePassBuddyMutation,
  useSendRequestMutation,
  useUnpassBuddyMutation,
} from "@/app/api";
import {
  markSent,
  passBuddy,
  selectLastPassed,
  selectVisibleBuddies,
  setMode,
  setSort,
  undoPass,
  unmarkSent,
} from "@/features/discover/discoverSlice";
import { cn, errMsg } from "@/lib/utils";
import { Empty, PageTitle } from "@/components/ui/States";
import SwipeDeck from "@/components/buddy/SwipeDeck";
import FeedView from "@/components/buddy/FeedView";

const LIMIT = 20;

// Backend 4xx messages from /buddies/discover that mean "finish setup first"
const setupHint = (e) => {
  const m = e?.data?.message ?? "";
  if (/preferences/i.test(m))
    return { text: m, to: "/preferences", label: "Set preferences" };
  if (/gender|date of birth/i.test(m))
    return { text: m, to: "/profile", label: "Complete profile" };
  if (/profile/i.test(m))
    return { text: m, to: "/onboarding", label: "Create profile" };
  return null;
};

export default function Discover() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { mode, sort, page, hasNext, items } = useSelector((s) => s.discover);
  const buddies = useSelector(selectVisibleBuddies);
  const lastPassed = useSelector(selectLastPassed);
  const [fetchPage, { isFetching }] = useLazyDiscoverQuery();
  const [sendRequest] = useSendRequestMutation();
  const [passOnServer] = usePassBuddyMutation();
  const [unpassOnServer] = useUnpassBuddyMutation();
  const [error, setError] = useState(null);
  const [firstLoad, setFirstLoad] = useState(true);

  // Swipe deck hides skipped people; the feed asks the server to include them again.
  const includePassed = mode === "feed";
  // The Feed lists everybody who is visible (not only people whose preferences match yours)
  const scope = mode === "feed" ? "everyone" : "match";

  const load = useCallback(
    async (p) => {
      setError(null);
      const res = await fetchPage({
        page: p,
        limit: LIMIT,
        includePassed,
        scope,
      });
      if (res.error) setError(res.error);
      setFirstLoad(false);
    },
    [fetchPage, includePassed, scope],
  );

  useEffect(() => {
    load(1);
  }, [load]); // refresh when entering the page or switching Swipe/Feed

  const loadMore = useCallback(() => {
    if (!isFetching && hasNext && !error && page > 0) load(page + 1);
  }, [isFetching, hasNext, error, page, load]);

  // swipe mode: top up the queue before it runs dry
  useEffect(() => {
    if (mode === "swipe" && buddies.length <= 3) loadMore();
  }, [mode, buddies.length, loadMore]);

  const like = useCallback(
    async (b) => {
      dispatch(markSent(b.userId)); // optimistic: card leaves immediately
      try {
        await sendRequest({ receiverId: b.userId }).unwrap();
        toast.success(`Request sent to ${b.name.split(" ")[0]}`, {
          icon: "🏋️",
        });
      } catch (e) {
        if (e?.status === 409) return toast(errMsg(e), { icon: "ℹ️" }); // already pending / connected → keep it hidden
        dispatch(unmarkSent(b.userId));
        toast.error(errMsg(e, "Could not send request"));
      }
    },
    [dispatch, sendRequest],
  );

  const pass = useCallback(
    (b) => {
      dispatch(passBuddy(b.userId)); // hide instantly
      passOnServer(b.userId); // remember it on the server so it survives refresh and other devices
    },
    [dispatch, passOnServer],
  );

  const undo = useCallback(() => {
    if (!lastPassed) return;
    dispatch(undoPass());
    unpassOnServer(lastPassed);
  }, [dispatch, lastPassed, unpassOnServer]);

  const blocked = useCallback((b) => dispatch(passBuddy(b.userId)), [dispatch]);
  const open = useCallback((b) => navigate(`/u/${b.userId}`), [navigate]);

  const hint = error && setupHint(error);
  const loading = firstLoad || isFetching;

  return (
    <>
      <PageTitle
        title="Discover"
        sub={
          mode === "swipe"
            ? buddies.length
              ? `${buddies.length} lifters near you, best matches first`
              : "Lifters near you"
            : "Snaps, people in your city and everyone on GymBuddy"
        }
        right={
          <div className="flex items-center gap-2">
            {mode === "feed" && (
              <select
                value={sort}
                onChange={(e) => dispatch(setSort(e.target.value))}
                aria-label="Sort suggestions"
                className="h-10 rounded-full border border-line bg-card px-4 text-sm font-semibold outline-none focus:border-accent"
              >
                <option value="match">Best match</option>
                <option value="distance">Nearest</option>
              </select>
            )}
            <div
              className="flex rounded-full border border-line bg-card p-1"
              role="tablist"
              aria-label="View mode"
            >
              {[
                ["swipe", "Swipe", Layers],
                ["feed", "Feed", LayoutGrid],
              ].map(([m, label, Icon]) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => dispatch(setMode(m))}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition",
                    mode === m
                      ? "bg-accent text-accent-ink"
                      : "text-muted hover:text-fg",
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {hint ? (
        <Empty
          icon={Compass}
          title="One more step"
          text={hint.text}
          action={{ to: hint.to, label: hint.label }}
        />
      ) : error && !items.length && mode === "swipe" ? (
        <Empty
          icon={RefreshCw}
          title="Couldn't load suggestions"
          text={errMsg(error)}
          action={{ onClick: () => load(1), label: "Try again" }}
        />
      ) : mode === "swipe" ? (
        <SwipeDeck
          buddies={buddies}
          loading={loading}
          onLike={like}
          onPass={pass}
          onBlocked={blocked}
          onOpen={open}
          onUndo={undo}
          canUndo={Boolean(lastPassed)}
          onSeeFeed={() => dispatch(setMode("feed"))}
        />
      ) : (
        <FeedView
          buddies={buddies}
          loading={loading}
          onLike={like}
          onBlocked={blocked}
          onOpen={open}
          onEnd={loadMore}
          loadingMore={isFetching && buddies.length > 0}
        />
      )}

      {mode === "swipe" && !hint && (
        <p className="mt-10 text-center text-xs text-muted">
          Skipped people move to your Feed.{" "}
          <Link
            to="/preferences"
            className="font-semibold text-accent hover:underline"
          >
            Change who you see
          </Link>
        </p>
      )}
    </>
  );
}
