import { expect, it } from "vitest";

import { navSectionOf } from "@/lib/nav";

it("knows which section a page is in", () => {
  expect(navSectionOf("/")).toBe("home");
  expect(navSectionOf("/topics/numbers")).toBe("lessons");
  expect(navSectionOf("/levels/level-2/home-and-places")).toBe("lessons");
  expect(navSectionOf("/read/surahs/112")).toBe("foundations");
  expect(navSectionOf("/vocabulary/names-of-allah")).toBe("vocabulary");
  expect(navSectionOf("/grammar/plurals")).toBe("grammar");
  expect(navSectionOf("/practice/verb-families")).toBe("practice");
  expect(navSectionOf("/about")).toBeNull();
  expect(navSectionOf("/reading-room")).toBeNull();
});
