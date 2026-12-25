// Everyday use through the real controls: the people panel, chat, the media devices, invites, first steps and small screens.
import { check, summary, resetChecks, launch, joinAs, waitFor, walkTo, sleep, APP } from "../lib.mjs";

const read = (u, fn, arg) => (u.page ?? u).evaluate(fn, arg);
/** Buttons matching the selector that are cut off, off screen or under something else. */
const blocked = (u, selector) => read(u, (selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility()).filter((el) => {
  const r = el.getBoundingClientRect();
  if (r.width < 1 || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) return true;
  return [[r.x + 3, r.y + r.height / 2], [r.x + r.width / 2, r.y + r.height / 2], [r.right - 3, r.y + r.height / 2]].some(([x, y]) => !el.contains(document.elementFromPoint(x, y)));
}).map((el) => el.getAttribute("aria-label") || el.title || el.textContent), selector);
const overlap = (u, a, b) => read(u, ([a, b]) => {
  const boxes = (s) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
  return boxes(a).some((p) => boxes(b).some((q) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1));
}, [a, b]);
const press = (u, label, selector = "button") => read(u, ([label, selector]) => {
  const b = [...document.querySelectorAll(selector)].find((x) => x.textContent.trim() === label || x.getAttribute("aria-label") === label);
  if (!b) throw new Error("missing button: " + label);
  b.click();
}, [label, selector]);

export async function run(ctx) {
  resetChecks();
  const browser = await launch();
  try {
    const t = String(Date.now() % 10000);
    // ---- joining: first steps, and an invite that does not work
    const bad = await (await browser.createBrowserContext()).newPage();
    await bad.goto(APP + "/?invite=nope", { waitUntil: "domcontentloaded" });
    await bad.waitForSelector("input");
    await bad.type("input", "Late" + t);
    await bad.click("button.primary");
    await waitFor(() => bad.$(".join .error"), { what: "join error" });
    check("a dead invite link says what is wrong", /invite/i.test(await bad.$eval(".join .error", (e) => e.textContent)), await bad.$eval(".join .error", (e) => e.textContent));
    await bad.close();
    const shut = await (await browser.createBrowserContext()).newPage();
    await shut.evaluateOnNewDocument(() => { const f = window.fetch; window.fetch = (u, o) => (u === "/api/me" ? Promise.resolve(new Response('{"authenticated":false,"dev":false,"demo":null}')) : f(u, o)); });
    await shut.goto(APP, { waitUntil: "domcontentloaded" });
    await shut.waitForSelector(".join-card");
    check("an invite-only office says so before anybody fills the form", /by invitation/.test(await shut.$eval(".join-card", (e) => e.textContent)));
    await shut.close();

    const a = await joinAs(browser, "Admin", { cookie: ctx.adminCookie, viewport: { width: 1280, height: 720 } });
    const b = await joinAs(browser, "Uma" + t, { viewport: { width: 1280, height: 720 } });
    check("a first visit explains how to move and talk", /arrow/i.test(await read(b, () => document.querySelector(".welcome")?.textContent ?? "")));
    await press(b, "Got it", ".welcome button");
    await sleep(100);
    check("the explanation closes and is remembered", await read(b, () => !document.querySelector(".welcome") && !!localStorage.getItem("tilework.welcomed")));

    // ---- people panel
    for (const [w, h] of [[1280, 720], [900, 600], [800, 450]]) {
      await b.page.setViewport({ width: w, height: h });
      await sleep(250);
      await read(b, () => document.querySelector(".people li:nth-child(2)").scrollIntoView({ block: "nearest" }));
      const cut = await blocked(b, ".people li:nth-child(2) button");
      check("no action of a person is cut off at " + w + "x" + h, cut.length === 0, cut.join(", "));
    }
    await b.page.setViewport({ width: 1280, height: 720 });
    await press(b, "Message Admin", ".people button");
    await waitFor(() => read(b, () => document.activeElement?.matches(".composer input")), { what: "composer focus", timeout: 5000 });
    await b.page.keyboard.type("psst https://example.com/a?b=1.");
    await b.page.keyboard.press("Enter");
    await waitFor(() => read(a, () => window.__tilework.state.chat.some((m) => m.sc === "d")), { what: "direct message" });
    check("Message opens the direct chat ready to type", true);
    await read(a, () => window.__tilework.session.chat("o", "for everybody"));
    await waitFor(() => read(a, () => document.querySelector('.tabs button[title="Chat"] .badge [aria-hidden]')?.textContent === "1"), { what: "unread badge", timeout: 5000 });
    await press(a, "Chat", '.tabs button[title="Chat"], .tabs button[aria-label^="Chat"]').catch(() => a.page.click('.tabs button[title="Chat"]'));
    await waitFor(() => read(a, (n) => document.querySelector(".chat .chip.on")?.textContent.includes(n), b.name), { what: "opens on the unread direct chat", timeout: 5000 });
    check("opening the chat lands on the unread direct message", true);
    const link = await read(a, () => { const l = document.querySelector(".msg a"); return l && { href: l.href, rel: l.rel, target: l.target, time: !!document.querySelector(".msg time")?.textContent }; });
    check("links are clickable, open apart and messages show the time", link?.href === "https://example.com/a?b=1" && /noopener/.test(link.rel) && link.target === "_blank" && link.time, JSON.stringify(link));
    await read(b, () => window.__tilework.session.chat("o", "second scope"));
    await waitFor(() => read(a, () => [...document.querySelectorAll(".chat .chip")].find((c) => c.textContent.startsWith("Office"))?.querySelector(".badge [aria-hidden]")?.textContent === "1"), { what: "office chip badge", timeout: 5000 });
    check("another chat with something new shows its own count", true);

    // ---- keyboard: Enter writes, Escape walks
    await a.page.click('.tabs button[title="Chat"]');
    await read(a, () => document.activeElement?.blur());
    await a.page.keyboard.press("Enter");
    await waitFor(() => read(a, () => document.activeElement?.matches(".composer input")), { what: "Enter focuses the composer", timeout: 5000 });
    await a.page.keyboard.press("Escape");
    check("Enter opens the chat to write and Escape goes back to the map", await read(a, () => !document.activeElement?.matches("input")));

    await read(a, () => window.__tilework.view.setDirection(0, 0));
    await a.page.keyboard.down("d");
    await sleep(200);
    await a.page.keyboard.press("Enter");
    await waitFor(() => read(a, () => document.activeElement?.matches(".composer input")), { what: "composer while walking", timeout: 5000 });
    await a.page.keyboard.up("d");
    await sleep(250);
    const s0 = await read(a, () => window.__tilework.view.position());
    await sleep(500);
    const s1 = await read(a, () => window.__tilework.view.position());
    check("releasing a key after the chat took the keyboard stops the avatar", Math.hypot(s1.x - s0.x, s1.y - s0.y) < 1, Math.hypot(s1.x - s0.x, s1.y - s0.y).toFixed(1) + " px");
    await a.page.keyboard.press("Escape");

    // ---- inviting
    await a.page.click('.tabs button[title="People"]');
    await press(a, "Invite people", ".panel button");
    await waitFor(() => a.page.$(".modal .admin-form"), { what: "invite form", timeout: 5000 });
    check("an administrator can invite from the people panel", true);
    await a.page.keyboard.press("Escape");
    check("members do not get the invite button", await read(b, () => !document.querySelector(".panel .invite")));

    // ---- a call on a small window, and changing devices without leaving it
    for (const u of [a, b]) await read(u, () => window.__tilework.session.setConsent(true));
    const at = await read(a, () => window.__tilework.view.position());
    await walkTo(b, at.x, at.y);
    await waitFor(() => read(a, () => window.__tilework.state.conv?.state === "live" && !!document.querySelector(".dock .tile")), { what: "call", timeout: 30000 });
    // The names follow the call by a render or two: wait for them instead of reading once.
    const named = await waitFor(() => read(a, (n) => (document.querySelector(".convline")?.textContent ?? "").includes(n), b.name), { what: "name in the call", timeout: 5000 }).then(() => true, () => false);
    check("the call says who is in it", named);
    for (const [w, h] of [[900, 600], [800, 450]]) {
      await a.page.setViewport({ width: w, height: h });
      await sleep(250);
      check("videos do not cover the reactions at " + w + "x" + h, !(await overlap(a, ".dock .tile", ".reaction-row")));
    }
    await a.page.setViewport({ width: 1280, height: 720 });
    await a.page.click(".bar-row .round.ghost");
    await press(a, "Audio and video", ".modal [role=tab]");
    await press(a, "Choose devices", ".modal button");
    const mic = await waitFor(() => read(a, () => { const o = [...document.querySelectorAll(".modal select")][0]?.options; return o && o.length > 2 ? o[o.length - 1].value : null; }), { what: "device list" });
    await a.page.select(".modal select", mic);
    await press(a, "Save", ".modal button");
    await waitFor(() => read(a, (mic) => window.__tilework.media.room?.getActiveDevice("audioinput") === mic, mic), { what: "microphone switched", timeout: 8000 });
    check("the microphone can be changed during a call", await read(a, () => window.__tilework.state.conv?.state === "live"));

    // ---- phone
    const phone = await joinAs(browser, "Pho" + t, { viewport: { width: 390, height: 844, isMobile: true, hasTouch: true } });
    await sleep(300);
    const top = await blocked(phone, ".topbar button");
    check("the top bar fits a phone", top.length === 0, top.join(", "));
    check("the movement pad and the media bar do not overlap on a phone", !(await overlap(phone, ".touchpad button", ".bar-row")));
    check("the minimap leaves room for the map on a phone", (await read(phone, () => document.querySelector(".minimap").getBoundingClientRect().width / innerWidth)) <= 0.4);
    await phone.page.screenshot({ path: ctx.dir + "/usability-phone.png" });

    const logs = [a, b, phone].flatMap((u) => u.logs);
    check("no console errors", logs.length === 0, logs.join(" | ").slice(0, 300));
  } catch (e) {
    check("scenario completed", false, e.message);
  } finally {
    await browser.close();
  }
  return summary();
}
