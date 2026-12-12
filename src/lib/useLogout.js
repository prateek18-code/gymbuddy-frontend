import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { api, useLogoutMutation } from "@/app/api";
import { loggedOut } from "@/features/auth/authSlice";
import { resetDiscover } from "@/features/discover/discoverSlice";
import { disconnectSocket } from "@/lib/socket";

/** Clears server cookies, socket, and every cached query – then goes to /login. */
export default function useLogout() {
  const [logout] = useLogoutMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  return async (message) => {
    try { await logout().unwrap(); } catch { /* cookies may already be gone */ }
    disconnectSocket();
    dispatch(loggedOut());
    dispatch(resetDiscover());
    dispatch(api.util.resetApiState());
    if (message) toast.success(message);
    navigate("/login", { replace: true });
  };
}
