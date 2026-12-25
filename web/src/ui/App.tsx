import { useEffect, useSyncExternalStore } from "react";
import { JoinScreen } from "./JoinScreen";
import { OfficeScreen } from "./OfficeScreen";
import { setState, useStore } from "../store";
import { getLocale, subscribeLocale } from "../i18n";

export function App() {
  useSyncExternalStore(subscribeLocale, getLocale);
  const phase = useStore((s) => s.phase);
  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((j: { authenticated?: boolean; dev?: boolean; demo?: { resetHours: number; nextReset: number } | null }) =>
        setState({ phase: j.authenticated ? "play" : "join", demo: j.demo ?? null, openJoin: j.dev !== false }))
      .catch(() => setState({ phase: "join" }));
  }, []);
  if (phase === "boot") return <div className="boot" />;
  if (phase === "join") return <JoinScreen />;
  return <OfficeScreen />;
}
