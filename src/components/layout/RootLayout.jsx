import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { useSelector } from "react-redux";
import { Toaster } from "react-hot-toast";
import SmoothScroll from "@/components/motion/SmoothScroll";
import useSeo from "@/seo/useSeo";

export default function RootLayout() {
  const mode = useSelector((s) => s.theme.mode);
  useSeo(); // title, description, canonical, robots and structured data for the current route

  // child effects (Landing) have already read the prerender flag by now; clear it so later visits animate normally
  useEffect(() => { delete document.getElementById("root")?.dataset.prerendered; }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", mode === "dark");
    try { localStorage.setItem("gb-theme", mode); } catch { /* ignore */ }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", mode === "dark" ? "#09090a" : "#f4f5f7");
  }, [mode]);

  return (
    <>
      <SmoothScroll />
      <Outlet />
      <Toaster position="top-center" toastOptions={{
        style: { background: "var(--card)", color: "var(--fg)", border: "1px solid var(--line)", borderRadius: "16px", fontSize: "14px", fontWeight: 600 },
        success: { iconTheme: { primary: "var(--teal)", secondary: "var(--card)" } },
        error: { iconTheme: { primary: "var(--rose)", secondary: "var(--card)" } },
      }} />
    </>
  );
}
