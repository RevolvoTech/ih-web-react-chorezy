import { readFile } from "node:fs/promises";
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";

async function moduleUrl(path, imports = {}) {
  let text = ts.transpileModule(await readFile(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  for (const [name, url] of Object.entries(imports)) text = text.replace(`from "${name}"`, `from "${url}"`);
  return `data:text/javascript;base64,${Buffer.from(text).toString("base64")}`;
}
const routesUrl = await moduleUrl("../src/privacy/routes.ts");
const { isPrivateRoute } = await import(routesUrl);
const { publicAnalyticsEvent } = await import(await moduleUrl("../src/privacy/analytics.ts", { "./routes": routesUrl }));

test("deletion, claim return, privacy and staff pages have one private route boundary", () => {
  for (const path of ["/account-deletion", "/account-deletion/", "/account-claims", "/account-claims/", "/account-claims/return/", "/privacy/", "/admin", "/admin/deletions/", null]) {
    assert.equal(isPrivateRoute(path), true, String(path));
  }
});
test("ordinary marketing routes and lookalike names remain public", () => {
  for (const path of ["/", "/chores/", "/safety/", "/account-claims-guide/", "/administrator/"]) assert.equal(isPrivateRoute(path), false, path);
  const original = { type: "pageview", url: "https://chorezy.com/chores/" };
  assert.equal(publicAnalyticsEvent(original), original);
});
test("a callback installed on marketing drops private pageviews and events after navigation", () => {
  for (const type of ["pageview", "event"]) {
    for (const path of ["/account-claims/return/?reference=neutral-fixture", "/account-deletion/", "/privacy/", "/admin/deletions/", "/%61ccount-claims/"]) {
      assert.equal(publicAnalyticsEvent({ type, url: `https://chorezy.com${path}` }), null);
    }
  }
});
test("unparseable or non-web event URLs cannot reach collection", () => {
  for (const url of ["https://[", "/%zz", "javascript:neutral", "data:text/plain,neutral"]) assert.equal(publicAnalyticsEvent({ type: "pageview", url }), null);
});
