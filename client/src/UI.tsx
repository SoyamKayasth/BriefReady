import { useState, type MouseEvent, type ReactNode } from "react";
import {
  FileCheck2,
  Sun,
  Moon,
  Monitor,
  CheckCircle2,
  HelpCircle,
  CircleAlert,
  Ban,
  Inbox,
} from "lucide-react";
import type { Finding } from "shared";

const themes = { Light: Sun, Dark: Moon, System: Monitor };
type Theme = keyof typeof themes;
function preference(): Theme {
  try {
    const value = localStorage.getItem("briefready.theme");
    if (value === "Light" || value === "Dark") return value;
  } catch {
    /* Tab only */
  }
  return "System";
}
const initial = preference();
document.documentElement.dataset.theme = initial;
export function Appearance() {
  const [theme, set] = useState(initial),
    [blocked, warn] = useState(false);
  return (
    <div className="appearance" role="group" aria-label="Appearance">
      {(Object.keys(themes) as Theme[]).map((name) => {
        const Icon = themes[name];
        return (
          <button
            key={name}
            aria-label={name + " mode"}
            title={name + " mode"}
            aria-pressed={theme === name}
            onClick={() => {
              document.documentElement.dataset.theme = name;
              set(name);
              try {
                localStorage.setItem("briefready.theme", name);
                warn(false);
              } catch {
                warn(true);
              }
            }}
          >
            <Icon />
          </button>
        );
      })}
      {blocked && <small>Tab only</small>}
    </div>
  );
}
export function Brand({
  leave,
}: {
  leave?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <a className="brand" href="/" onClick={leave} aria-label="BriefReady home">
      <i>
        <FileCheck2 />
      </i>
      BriefReady
    </a>
  );
}
export const states = {
  Confirmed: CheckCircle2,
  Unclear: HelpCircle,
  Missing: CircleAlert,
  Excluded: Ban,
};
export type Status = keyof typeof states;
export const statusOf = (f: Finding): Status =>
  f.intent === "excluded" && f.status === "Confirmed" ? "Excluded" : f.status;
export function Badge({ status }: { status: Status }) {
  const Icon = states[status];
  return (
    <span className={"badge " + status}>
      <Icon />
      {status}
    </span>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <Inbox />
      <h3>{title}</h3>
      {children}
    </div>
  );
}
export function reveal(el?: Element | null) {
  el?.scrollIntoView({
    block: "nearest",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}
