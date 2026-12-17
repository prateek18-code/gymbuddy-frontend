import { useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { Bell, Flame, LogOut, MessageCircle, Newspaper, Settings, SlidersHorizontal, UserPlus, UserRound, Users } from "lucide-react";
import { api, useGetMyProfileQuery, useGetReceivedQuery, useGetUnreadCountQuery } from "@/app/api";
import { apiExtra, useGetInboxSummaryQuery } from "@/app/apiExtra";
import { connectSocket, disconnectSocket, socket } from "@/lib/socket";
import useLogout from "@/lib/useLogout";
import Logo from "@/components/ui/Logo";
import Avatar from "@/components/ui/Avatar";
import ThemeToggle from "@/components/ui/ThemeToggle";
import GridTrail from "@/components/motion/GridTrail";
import AdSlot from "@/components/ui/AdSlot";
import { cn } from "@/lib/utils";

// Desktop sidebar
const NAV = [
  { to: "/discover", label: "Discover", icon: Flame },
  { to: "/posts", label: "Posts", icon: Newspaper },
  { to: "/messages", label: "Messages", icon: MessageCircle, badge: "messages" },
  { to: "/requests", label: "Requests", icon: UserPlus, badge: "requests" },
  { to: "/buddies", label: "Buddies", icon: Users },
  { to: "/notifications", label: "Alerts", icon: Bell, badge: "unread" },
  { to: "/profile", label: "Profile", icon: UserRound },
];
// Phone bottom bar: five tabs. Requests and Alerts move to the top bar.
const TABS = NAV.filter((n) => ["/discover", "/posts", "/messages", "/buddies", "/profile"].includes(n.to));
const EXTRA = [
  { to: "/preferences", label: "Preferences", icon: SlidersHorizontal },
  { to: "/settings", label: "Settings", icon: Settings },
];

function Badge({ n }) {
  if (!n) return null;
  return <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold leading-5 text-accent-ink">{n > 9 ? "9+" : n}</span>;
}

export default function AppLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const logout = useLogout();
  const { user, status } = useSelector((s) => s.auth);
  const { data: profile } = useGetMyProfileQuery();
  const { data: unread = 0 } = useGetUnreadCountQuery();
  const { data: received = [] } = useGetReceivedQuery();
  const { data: inbox } = useGetInboxSummaryQuery();
  const counts = { unread, requests: received.length, messages: (inbox?.unreadChats ?? 0) + (inbox?.requests ?? 0) };

  // session died (refresh failed) → back to login
  useEffect(() => { if (status === "guest") navigate("/login", { replace: true }); }, [status, navigate]);

  // one socket for the whole signed-in area
  useEffect(() => {
    connectSocket();
    const refreshInbox = () => dispatch(apiExtra.util.invalidateTags(["Conversations", "Conversation", "InboxSummary"]));
    const onNotification = (n) => {
      dispatch(api.util.invalidateTags(["UnreadCount", "Notifications", "Requests", "Connections"]));
      refreshInbox();
      const here = window.location.pathname;
      if (!here.startsWith("/chat/") && !here.startsWith("/messages/")) toast(`${n.title} · ${n.message}`, { icon: "🔔" });
    };
    socket.on("new_notification", onNotification);
    socket.on("conversation_updated", refreshInbox); // new message, accepted request, group changes
    return () => {
      socket.off("new_notification", onNotification);
      socket.off("conversation_updated", refreshInbox);
      disconnectSocket();
    };
  }, [dispatch]);

  const inChat = pathname.startsWith("/chat/") || /^\/messages\/[^/]+/.test(pathname);

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh flex-col border-r border-line bg-card/40 p-5 lg:flex">
        <Logo className="mb-8 px-1" />
        <nav className="flex flex-col gap-1" aria-label="Main">
          {[...NAV, ...EXTRA].map(({ to, label, icon: Icon, badge }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) => cn("relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-colors",
                isActive ? "text-accent-ink" : "text-muted hover:bg-card2 hover:text-fg")}>
              {({ isActive }) => (<>
                {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-0 rounded-2xl bg-accent" transition={{ type: "spring", damping: 28, stiffness: 340 }} />}
                <Icon className="relative size-5" /><span className="relative">{label}</span>
                {badge && <span className="relative ml-auto"><Badge n={counts[badge]} /></span>}
              </>)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
          <Avatar name={user?.name ?? "You"} src={profile?.profilePhoto} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{user?.name ?? "Athlete"}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
          <ThemeToggle className="size-9" />
          <button onClick={() => logout()} aria-label="Log out" className="grid size-9 place-items-center rounded-full text-muted hover:bg-card2 hover:text-rose"><LogOut className="size-4.5" /></button>
        </div>
      </aside>

      <div className="min-w-0">
        {/* mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/80 px-4 py-3 backdrop-blur lg:hidden">
          <Logo />
          <div className="flex items-center gap-1">
            {[["/requests", UserPlus, "Requests", counts.requests], ["/notifications", Bell, "Alerts", counts.unread]].map(([to, Icon, label, n]) => (
              <NavLink key={to} to={to} aria-label={label}
                className={({ isActive }) => cn("relative grid size-9 place-items-center rounded-full transition hover:bg-card2", isActive ? "text-accent" : "text-muted")}>
                <Icon className="size-5" />
                {n > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent" />}
              </NavLink>
            ))}
            <ThemeToggle className="size-9" />
          </div>
        </header>

        <div className="relative">
          {!inChat && <GridTrail className="!fixed opacity-60 lg:left-[264px]" />}
          <motion.main key={pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: "easeOut" }}
            className={cn("relative mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-8 lg:pb-12 lg:pt-10", inChat && "max-w-4xl pb-20 pt-3 lg:pb-6 lg:pt-6")}>
            <Outlet />
            {!inChat && <AdSlot className="mt-12" />}
          </motion.main>
        </div>
      </div>

      {/* mobile tab bar */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="mx-auto flex max-w-lg items-center justify-around px-2 py-1.5">
          {TABS.map(({ to, label, icon: Icon, badge }) => (
            <li key={to}>
              <NavLink to={to} className={({ isActive }) => cn("relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold", isActive ? "text-accent" : "text-muted")}>
                <Icon className="size-5.5" />{label}
                {badge && counts[badge] > 0 && <span className="absolute right-1.5 top-0.5 size-2 rounded-full bg-accent" />}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}