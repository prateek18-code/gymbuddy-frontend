import { useRouteError } from "react-router-dom";
import Button from "@/components/ui/Button";

export default function RouteError({ notFound }) {
  const err = useRouteError?.();
  const is404 = notFound || err?.status === 404;
  return (
    <div className="grid min-h-svh place-items-center px-6 text-center">
      <div>
        <p className="display text-8xl font-extrabold text-accent">{is404 ? "404" : "Oops"}</p>
        <h1 className="display-tight mt-3 text-2xl font-bold">{is404 ? "That page skipped leg day." : "Something broke on our side."}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{is404 ? "The link may be wrong or the page was moved." : err?.message || "Try reloading the page."}</p>
        <Button to="/" className="mt-6">Back to home</Button>
      </div>
    </div>
  );
}
