import { Link, Navigate, useParams } from "react-router-dom";
import { useGetConversationByConnectionQuery } from "@/app/apiExtra";
import { errMsg } from "@/lib/utils";
import { Spinner } from "@/components/ui/States";

/** /chat/:connectionId (Buddies page, notifications, old links) → the buddy's conversation. */
export default function ChatRedirect() {
  const { connectionId } = useParams();
  const { data, isError, error } = useGetConversationByConnectionQuery(connectionId);

  if (data?._id) return <Navigate to={`/messages/${data._id}`} replace />;

  if (isError) {
    return (
      <div className="grid place-items-center py-24 text-center">
        <p className="display-tight text-xl font-bold">This chat isn't available</p>
        <p className="mt-1 text-sm text-muted">{errMsg(error, "The connection may have been removed.")}</p>
        <Link to="/buddies" className="mt-5 font-semibold text-accent hover:underline">Back to buddies</Link>
      </div>
    );
  }

  return <Spinner />;
}