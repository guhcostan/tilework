import assert from "node:assert/strict";
import { test } from "node:test";
import { splitLinks } from "../src/ui/chatText.ts";

const links = (s: string) => splitLinks(s).filter((p) => p.href).map((p) => p.href);

test("the parts always add up to the message", () => {
  for (const s of ["", "hi", "https://a.b", "x https://a.b/c, y (http://c.d/e_(f)) z.", "https://"]) {
    assert.equal(splitLinks(s).map((p) => p.text).join(""), s);
  }
});

test("addresses end before the punctuation of the sentence", () => {
  assert.deepEqual(links("see https://example.com/a?b=1."), ["https://example.com/a?b=1"]);
  assert.deepEqual(links("(https://example.com/a), ok"), ["https://example.com/a"]);
  assert.deepEqual(links("https://en.wikipedia.org/wiki/Tile_(game)"), ["https://en.wikipedia.org/wiki/Tile_(game)"]);
  assert.deepEqual(links("https://a.b/1 https://a.b/2"), ["https://a.b/1", "https://a.b/2"]);
});

test("only http and https become links", () => {
  assert.deepEqual(links("javascript:alert(1) data:text/html,x ftp://a.b file:///etc www.a.b"), []);
});
