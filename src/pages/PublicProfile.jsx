import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Dumbbell,
  MapPin,
  MessageCircle,
  Pencil,
  UserCheck,
} from "lucide-react";
import {
  useAcceptRequestMutation,
  useGetPublicProfileQuery,
  useSendRequestMutation,
} from "@/app/api";
import { EXPERIENCE, GOALS, labelOf } from "@/lib/constants";
import { avatarGradient, errMsg, initials } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { Empty, Spinner } from "@/components/ui/States";
import { Tag } from "@/components/buddy/BuddyBits";
import UserActions from "@/components/buddy/UserActions";
import PostsGrid from "@/components/profile/PostsGrid";
import { WORKOUTS } from "@/lib/constants";
import { useOpenDirectConversationMutation } from "@/app/apiExtra";

export default function PublicProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const {
    data: p,
    isLoading,
    isError,
    error,
  } = useGetPublicProfileQuery(userId);
  const [sendRequest, { isLoading: sending }] = useSendRequestMutation();
  const [accept, { isLoading: accepting }] = useAcceptRequestMutation();
  const [openDirect, { isLoading: opening }] =
    useOpenDirectConversationMutation();

  if (isLoading) return <Spinner />;
  if (isError || !p) {
    return (
      <Empty
        icon={UserCheck}
        title="Profile not available"
        text={errMsg(
          error,
          "This person may have hidden their profile or the account no longer exists.",
        )}
        action={{ to: "/discover", label: "Back to Discover" }}
      />
    );
  }

  const first = p.name.split(" ")[0];

  const connect = async () => {
    try {
      await sendRequest({ receiverId: p.userId }).unwrap();
      toast.success(`Request sent to ${first}`, { icon: "🏋️" });
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  // Not buddies yet: opens a message request chat (the first message waits for them to accept)
  const message = async () => {
    try {
      const c = await openDirect(p.userId).unwrap();
      navigate(`/messages/${c._id}`);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const acceptRequest = async () => {
    try {
      await accept(p.requestId).unwrap();
      toast.success(`You and ${first} are buddies now`);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <button
        onClick={() => navigate(-1)}
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted transition hover:text-fg"
      >
        <ArrowLeft className="size-4.5" />
        Back
      </button>

      <div className="grid gap-8 md:grid-cols-[minmax(0,320px)_1fr]">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-[2rem] border border-line md:mx-0"
          style={{ background: avatarGradient(p.userId) }}
        >
          {p.profilePhoto ? (
            <img
              src={p.profilePhoto}
              alt={`${p.name}'s photo`}
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center font-display text-[8rem] font-black text-white/90">
              {initials(p.name)}
            </span>
          )}
        </motion.div>

        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="display truncate text-4xl font-extrabold">
                {p.name}
                {p.age ? (
                  <span className="font-light text-muted">, {p.age}</span>
                ) : null}
              </h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                {p.city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-4" />
                    {p.city}
                  </span>
                )}
                {p.distanceKm != null && (
                  <span>
                    {p.distanceKm < 1 ? "Less than 1" : p.distanceKm} km away
                  </span>
                )}
                {p.gym?.gymName && (
                  <span className="flex items-center gap-1">
                    <Dumbbell className="size-4" />
                    {p.gym.gymName}
                  </span>
                )}
              </p>
            </div>
            {!p.isSelf && (
              <UserActions
                userId={p.userId}
                name={p.name}
                onBlocked={() => navigate("/discover", { replace: true })}
              />
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {p.fitnessGoal && (
              <Tag tone="accent">{labelOf(GOALS, p.fitnessGoal)}</Tag>
            )}
            {p.experienceLevel && (
              <Tag>{labelOf(EXPERIENCE, p.experienceLevel)}</Tag>
            )}
            {p.workoutType?.map((w) => (
              <Tag key={w}>{labelOf(WORKOUTS, w)}</Tag>
            ))}
          </div>

          {p.bio && <p className="mt-5 max-w-xl leading-relaxed">{p.bio}</p>}

          <div className="mt-7 flex flex-wrap gap-3">
            {p.isSelf ? (
              <Button to="/profile" variant="outline">
                <Pencil className="size-4.5" />
                Edit my profile
              </Button>
            ) : p.isConnected ? (
              <Button to={`/chat/${p.connectionId}`}>
                <MessageCircle className="size-4.5" />
                Message {first}
              </Button>
            ) : p.request === "sent" ? (
              <Button variant="outline" disabled>
                Request sent
              </Button>
            ) : p.request === "received" ? (
              <Button loading={accepting} onClick={acceptRequest}>
                <UserCheck className="size-4.5" />
                Accept {first}'s request
              </Button>
            ) : (
              <Button loading={sending} onClick={connect}>
                <Dumbbell className="size-4.5" strokeWidth={2.4} />
                Let's lift together
              </Button>
            )}
            {!p.isSelf && !p.isConnected && (
              <Button variant="outline" loading={opening} onClick={message}>
                <MessageCircle className="size-4.5" />
                Message
              </Button>
            )}
          </div>
          {p.isSelf && (
            <p className="mt-3 text-xs text-muted">
              This is how other people see your profile.{" "}
              <Link
                to="/profile"
                className="font-semibold text-accent hover:underline"
              >
                Manage posts and visibility
              </Link>
            </p>
          )}
        </div>
      </div>

      <div className="mt-12">
        <PostsGrid userId={p.userId} />
      </div>
    </>
  );
}
