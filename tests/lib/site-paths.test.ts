import { readdirSync } from "node:fs";
import { expect, it } from "vitest";

import { getSitePaths } from "@/lib/site-paths";

const NOT_LISTED = ["/admin/content-health", "/sync", "/offline"];

it("lists every ordinary page in the sitemap, once", () => {
  const paths = getSitePaths();
  expect(new Set(paths).size).toBe(paths.length);
  const pages = readdirSync("src/app", { recursive: true, encoding: "utf8" })
    .filter((file) => /(^|\/)page\.tsx$/.test(file))
    .map((file) => `/${file.replace(/\/?page\.tsx$/, "")}`);
  for (const page of pages.filter((p) => !NOT_LISTED.includes(p))) {
    const pattern = new RegExp(`^${page.replace(/\[[^\]]+\]/g, "[^/]+")}$`);
    expect(paths.some((path) => pattern.test(path)), page).toBe(true);
  }
});
