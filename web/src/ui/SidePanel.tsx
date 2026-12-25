import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { session } from "../session";
import { chatKey, getState, setState, useStore } from "../store";
import { getLocale, t, type Key } from "../i18n";
import { AvatarCanvas } from "./AvatarEditor";
import { dayOf, splitLinks } from "./chatText";
import { ChatIcon, MoreIcon, SendIcon, UsersIcon } from "./Icons";
import { statusColor } from "./StatusMenu";

type Scope = { sc: "o" | "g" } | { sc: "d"; peer: number };
const keyOf = (s: Scope) => chatKey(s.sc, s.sc === "d" ? s.peer : 0);

export function SidePanel({ onInvite }: { onInvite: () => void }) {
  // phones start with the map visible; the panel opens from its tab
  const [tab, setTab] = useState<"people" | "chat" | "">(() => (window.matchMedia?.("(max-width: 700px)").matches ? "" : "people"));
  const [scope, setScope] = useState<Scope>({ sc: "o" });
  /** Raised every time the composer should take the keyboard (Enter, or "Message" on a person). */
  const [focus, setFocus] = useState(0);
  const unread = useStore((s) => s.unread);
  const total = Object.values(unread).reduce((a, b) => a + b, 0);
  const view = tab === "chat" ? keyOf(scope) : "";

  // What is on screen is read, unless the browser tab is in the background.
  useEffect(() => {
    const seen = () => {
      if (!view || document.hidden || !getState().unread[view]) return;
      const { [view]: _, ...rest } = getState().unread;
      setState({ unread: rest });
    };
    setState({ chatView: view });
    seen();
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [view]);
  useEffect(() => {
    return () => setState({ chatView: "" });
  }, []);

  const openChat = () => {
    const direct = Object.keys(getState().unread).find((k) => k.startsWith("d"));
    if (direct) setScope({ sc: "d", peer: Number(direct.slice(1)) }); // somebody wrote to you: show that first
    setTab("chat");
  };

  const open = useRef(openChat);
  open.current = openChat;
  const isChat = tab === "chat";
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key !== "Enter" || e.repeat || e.isComposing || (el && el !== document.body && !el.closest(".stage")) || document.querySelector(".scrim, .editor")) return;
      e.preventDefault();
      if (!isChat) open.current();
      setFocus((n) => n + 1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [isChat]);

  return (
    <aside className={"side" + (tab ? " open" : "")}>
      <nav className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "people"} className={tab === "people" ? "on" : ""} onClick={() => setTab(tab === "people" ? "" : "people")} title={t("roster.title")}>
          <UsersIcon />
        </button>
        <button role="tab" aria-selected={isChat} className={isChat ? "on" : ""} onClick={() => { if (isChat) setTab(""); else openChat(); }} title={t("chat.title")}>
          <ChatIcon />
          {!isChat && <Unread n={total} />}
        </button>
      </nav>
      {tab === "people" && <People onInvite={onInvite} onDm={(peer) => { setScope({ sc: "d", peer }); setTab("chat"); setFocus((n) => n + 1); }} />}
      {isChat && <Chat scope={scope} setScope={setScope} focus={focus} onFocused={() => setFocus(0)} />}
    </aside>
  );
}

function Unread({ n = 0 }: { n?: number }) {
  if (!n) return null;
  return <b className="badge"><span aria-hidden="true">{n > 9 ? "9+" : n}</span><span className="sr-only">{t("chat.unread", { count: n })}</span></b>;
}

function People({ onDm, onInvite }: { onDm: (id: number) => void; onInvite: () => void }) {
  const roster = useStore((s) => s.roster);
  const me = useStore((s) => s.meId);
  const role = useStore((s) => s.role);
  const [q, setQ] = useState("");
  const [more, setMore] = useState(0);
  const list = useMemo(() => {
    const rank: Record<string, number> = { available: 0, busy: 1, away: 2, invisible: 3, offline: 4 };
    return [...roster.values()]
      .filter((p) => p.n.toLowerCase().includes(q.trim().toLowerCase()))
      .sort((a, b) => (a.id === me ? -1 : b.id === me ? 1 : 0) || rank[a.s] - rank[b.s] || a.n.localeCompare(b.n));
  }, [roster, q, me]);
  const online = [...roster.values()].filter((p) => p.s !== "offline").length;
  return (
    <section className="panel" aria-label={t("roster.title")}>
      <div className="panel-head">
        <h2>{t("roster.title")} <small>{online}</small></h2>
        {role === "admin" && <button className="btn invite" onClick={onInvite} aria-label={t("invite.title")} title={t("invite.title")}>+</button>}
      </div>
      <input className="search" type="search" placeholder={t("roster.search")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("roster.search")} />
      <ul className="people" tabIndex={0} aria-label={t("roster.title")}>
        {list.map((p) => (
          <li key={p.id}>
            <div className="person">
              <AvatarCanvas av={p.av} size={2} />
              <div className="who">
                <span className="nm" title={p.n}>{p.n}{p.id === me && <em> ({t("hud.you")})</em>}{p.h === 1 && <span role="img" aria-label={t("hand.raised")}> ✋</span>}</span>
                <span className="st"><i className="dot" style={{ background: statusColor[p.s] }} />{t(("status." + p.s) as Key)}{p.r === "admin" ? " · " + t("roster.admin") : ""}</span>
                {p.m && <span className="note" title={p.m}>{p.m}</span>}
              </div>
              {p.id !== me && p.s !== "offline" && (
                <div className="acts">
                  <button title={t("roster.dm")} aria-label={`${t("roster.dm")} ${p.n}`} onClick={() => onDm(p.id)}><ChatIcon /></button>
                  <button title={t("go.action")} aria-label={`${t("go.action")} ${p.n}`} onClick={() => session.goToPerson(p.id)}>🏃</button>
                  <button title={t("wave.action")} aria-label={`${t("wave.action")} ${p.n}`} onClick={() => session.wave(p.id)}>👋</button>
                  <button title={t("roster.more", { name: p.n })} aria-label={t("roster.more", { name: p.n })} aria-expanded={more === p.id} onClick={() => setMore(more === p.id ? 0 : p.id)}><MoreIcon /></button>
                </div>
              )}
            </div>
            {more === p.id && p.id !== me && p.s !== "offline" && (
              <div className="more-acts">
                <button className="chip" aria-label={`${t("follow.action")} ${p.n}`} onClick={() => { session.follow(p.id); setMore(0); }}>{t("follow.action")}</button>
                <button className="chip" aria-label={`${t("follow.lead")} ${p.n}`} onClick={() => { session.lead(p.id); setMore(0); }}>{t("follow.lead")}</button>
                <button className="chip" aria-label={`${t("roster.locate")}: ${p.n}`} onClick={() => { session.locate(p.id); setMore(0); }}>{t("roster.locate")}</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {q.trim() !== "" && list.length === 0 && <p className="muted">{t("roster.noMatch")}</p>}
      {online <= 1 && !q && (
        <div className="alone">
          <p className="muted">{t("roster.alone")}</p>
          {role === "admin" && <button className="btn" onClick={onInvite}>{t("invite.title")}</button>}
        </div>
      )}
    </section>
  );
}

const clock = (ts: number) => new Date(ts).toLocaleTimeString(getLocale(), { hour: "numeric", minute: "2-digit" });
const dayName = (ts: number) => (dayOf(ts) === dayOf(Date.now()) ? t("chat.today") : new Date(ts).toLocaleDateString(getLocale(), { weekday: "short", month: "short", day: "numeric" }));

function Chat({ scope, setScope, focus, onFocused }: { scope: Scope; setScope: (s: Scope) => void; focus: number; onFocused: () => void }) {
  const chat = useStore((s) => s.chat);
  const roster = useStore((s) => s.roster);
  const me = useStore((s) => s.meId);
  const conv = useStore((s) => s.conv);
  const unread = useStore((s) => s.unread);
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const atEnd = useRef(true);
  const peer = scope.sc === "d" ? scope.peer : 0;
  const msgs = chat.filter((m) => {
    if (scope.sc === "o") return m.sc === "o";
    if (scope.sc === "g") return m.sc === "g";
    return m.sc === "d" && (m.from === peer || m.to === peer);
  });
  const last = msgs[msgs.length - 1];
  useEffect(() => { atEnd.current = true; }, [scope]);
  // Follow new messages, but leave somebody who scrolled up to read where they are.
  useEffect(() => {
    const el = box.current;
    if (el && (atEnd.current || last?.from === me)) el.scrollTop = el.scrollHeight;
  }, [last?.id, scope, last?.from, me]);
  useEffect(() => {
    if (!focus) return;
    input.current?.focus();
    onFocused();
  }, [focus]);
  const name = (id: number) => roster.get(id)?.n ?? chat.find((m) => m.from === id && m.n)?.n ?? "?";
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    session.chat(scope.sc, v, scope.sc === "d" ? scope.peer : undefined);
    setText("");
  };
  const dmPeers = [...new Set(chat.filter((m) => m.sc === "d").map((m) => (m.from === me ? m.to! : m.from)))];
  if (scope.sc === "d" && !dmPeers.includes(scope.peer)) dmPeers.push(scope.peer);
  const chip = (s: Scope, label: string) => (
    <button key={keyOf(s)} className={"chip" + (keyOf(s) === keyOf(scope) ? " on" : "")} aria-pressed={keyOf(s) === keyOf(scope)} onClick={() => setScope(s)}>{label}<Unread n={unread[keyOf(s)]} /></button>
  );
  const silent = scope.sc === "g" && !conv;
  return (
    <section className="panel chat" aria-label={t("chat.title")}>
      <div className="chips">
        {chip({ sc: "o" }, t("chat.office"))}
        {chip({ sc: "g" }, t("chat.conversation"))}
        {dmPeers.map((id) => chip({ sc: "d", peer: id }, name(id)))}
      </div>
      <div className="msgs" role="log" tabIndex={0} aria-label={t("chat.title")} aria-live="polite" ref={box}
        onScroll={(e) => { const el = e.currentTarget; atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}>
        {silent ? <p className="muted">{t("chat.noConv")}</p> : msgs.length === 0 && <p className="muted">{t("chat.empty")}</p>}
        {msgs.map((m, i) => {
          const prev = msgs[i - 1];
          const newDay = !prev || dayOf(prev.ts) !== dayOf(m.ts);
          const joined = !newDay && prev.from === m.from && m.ts - prev.ts < 5 * 60 * 1000;
          return (
            <Fragment key={m.id}>
              {newDay && <div className="day">{dayName(m.ts)}</div>}
              <div className={"msg" + (m.from === me ? " mine" : "") + (joined ? " joined" : "")}>
                {!joined && <div className="by"><b>{m.from === me ? t("media.you") : roster.get(m.from)?.n ?? m.n ?? "?"}</b> <time dateTime={new Date(m.ts).toISOString()}>{clock(m.ts)}</time></div>}
                <span title={clock(m.ts)}>{splitLinks(m.text).map((p, j) => (p.href ? <a key={j} href={p.href} target="_blank" rel="noopener noreferrer nofollow">{p.text}</a> : p.text))}</span>
              </div>
            </Fragment>
          );
        })}
      </div>
      <form className="composer" onSubmit={send}>
        {/* conversation chat needs a conversation: say so instead of silently dropping the message */}
        <input ref={input} value={text} maxLength={500} disabled={silent} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Escape" && e.currentTarget.blur()} placeholder={silent ? t("chat.noConv") : scope.sc === "d" ? t("chat.dmWith", { name: name(scope.peer) }) : t("chat.placeholder")} aria-label={t("chat.placeholder")} />
        <button aria-label={t("chat.send")} disabled={silent}><SendIcon /></button>
      </form>
    </section>
  );
}
