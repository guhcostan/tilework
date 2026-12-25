// i18n coverage and locale switching. Run: node --test web/test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  apiError, auditDetail,
  en,
  getLocale,
  initLocale,
  localeLabel,
  resolveLocale,
  serverErrorText,
  setLocale,
  stripLangParam,
  t,
  zhCN,
  type Key,
} from "../src/i18n.ts";

const placeholders = (s: string) => [...s.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort();

test("zh-CN translates every English key with matching placeholders", () => {
  const enKeys = Object.keys(en) as Key[];
  assert.deepEqual(Object.keys(zhCN).sort(), [...enKeys].sort());
  for (const key of enKeys) {
    assert.ok(zhCN[key].trim().length > 0, `empty zh-CN for ${key}`);
    assert.deepEqual(placeholders(zhCN[key]), placeholders(en[key]), `placeholder mismatch for ${key}`);
  }
});

test("English stays the default locale", () => {
  setLocale("en");
  assert.equal(getLocale(), "en");
  assert.equal(t("join.title"), "Join Tilework");
});

test("switching to zh-CN translates text and interpolates variables", () => {
  setLocale("zh-CN");
  assert.equal(getLocale(), "zh-CN");
  assert.equal(t("join.title"), "加入 Tilework");
  assert.equal(t("wave.incoming", { name: "Ana" }), "Ana 向你挥手 👋");
  assert.equal(localeLabel("zh-CN"), "简体中文");
  assert.equal(localeLabel("en"), "English");
  setLocale("en");
});

test("common locale tags resolve to a supported locale", () => {
  assert.equal(resolveLocale("zh"), "zh-CN");
  assert.equal(resolveLocale("zh_CN"), "zh-CN");
  assert.equal(resolveLocale("zh-Hans-CN"), "zh-CN");
  assert.equal(resolveLocale("en-US"), "en");
  assert.equal(resolveLocale("fr"), null);
  assert.equal(resolveLocale(123), null);
});

test("an unknown locale leaves the current choice alone", () => {
  setLocale("zh-CN");
  assert.equal(setLocale("fr"), false);
  assert.equal(getLocale(), "zh-CN");
  setLocale("en");
});

test("initLocale applies a valid lang query once and otherwise keeps the stored choice", () => {
  const globals = globalThis as { location?: { search: string } };
  const prev = globals.location;
  try {
    globals.location = { search: "?invite=abc&lang=zh-CN" };
    assert.equal(initLocale("en"), "zh-CN");
    assert.equal(getLocale(), "zh-CN");
    globals.location = { search: "?invite=abc" };
    assert.equal(initLocale("zh-CN"), "zh-CN");
    assert.equal(initLocale("en"), "en");
  } finally {
    if (prev === undefined) delete globals.location;
    else globals.location = prev;
    setLocale("en");
  }
});

test("stripLangParam removes only lang and keeps invite", () => {
  assert.equal(stripLangParam("?invite=abc&lang=zh-CN"), "?invite=abc");
  assert.equal(stripLangParam("?lang=zh-CN&invite=abc"), "?invite=abc");
  assert.equal(stripLangParam("?lang=zh-CN"), "");
  assert.equal(stripLangParam("?invite=abc"), "?invite=abc");
  assert.equal(stripLangParam("?invite=abc&x=1&lang=en"), "?invite=abc&x=1");
});

test("known server errors are localized and unknown ones pass through", () => {
  setLocale("zh-CN");
  assert.equal(serverErrorText("rate limited"), "请求过于频繁");
  assert.equal(apiError("invite invalid, expired or exhausted", "join.error"), "邀请无效、已过期或已用完");
  assert.equal(serverErrorText("an office needs at least one admin"), zhCN["error.lastAdmin"]);
  assert.equal(apiError("custom validation error", "join.error"), "custom validation error");
  assert.equal(apiError(undefined, "join.error"), "无法加入，请重试。");
  setLocale("en");
  assert.equal(serverErrorText("rate limited"), "rate limited");
});

test("audit details preserve names and unfamiliar formats", () => {
  setLocale("zh-CN");
  try {
    assert.equal(auditDetail("role=admin"), "角色：管理员");
    assert.equal(auditDetail("member -> admin"), "成员 → 管理员");
    assert.equal(auditDetail("role=member uses=3 hours=2"), "成员，可用 3 次，2 小时内有效");
    assert.equal(auditDetail("rev=1 props=2 areas=3"), "版本 1，2 个物件，3 个区域");
    assert.equal(auditDetail("member of staff"), "member of staff");
  } finally { setLocale("en"); }
  assert.equal(auditDetail("role=admin"), "role=admin");
});
