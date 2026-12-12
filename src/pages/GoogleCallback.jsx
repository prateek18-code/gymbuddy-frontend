import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { useGetMeQuery } from "@/app/api";
import { loggedIn } from "@/features/auth/authSlice";
import { Spinner } from "@/components/ui/States";

/** Backend redirects here after Google login (cookies are already set). We just load who we are. */
export default function GoogleCallback() {
  const { data, isError } = useGetMeQuery(undefined, { refetchOnMountOrArgChange: true });
  const user = data?.user;
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      dispatch(loggedIn(user));
      navigate("/discover", { replace: true }); // route loader sends new users to /onboarding
    } else if (isError) {
      toast.error("Google login failed. Please try again.");
      navigate("/login", { replace: true });
    }
  }, [user, isError, dispatch, navigate]);

  return <div className="grid min-h-svh place-items-center"><Spinner label="Signing you in" /></div>;
}
