import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { LandingPage } from "./Landing";

const Workspace = lazy(() => import("./Workspace"));
const workspace = /^\/workspace\/?$/.test(location.pathname);
if (workspace) document.title = "Workspace · BriefReady";
createRoot(document.getElementById("root")!).render(
  workspace ? (
    <Suspense
      fallback={
        <main className="wrap skeleton" role="status">
          Opening workspace…
        </main>
      }
    >
      <Workspace />
    </Suspense>
  ) : (
    <LandingPage />
  ),
);
