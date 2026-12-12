import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { getMeta } from "./meta.js";
import { applyToDom } from "./head.js";

/** Keeps <title>, description, canonical, robots, Open Graph and JSON-LD in step with the current route. */
export default function useSeo() {
  const { pathname } = useLocation();
  useEffect(() => { applyToDom(getMeta(pathname)); }, [pathname]);
}
