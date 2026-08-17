import { describe, it, expect } from "vitest";
import { buildPublicItemUrl } from "../item-url";

describe("buildPublicItemUrl", () => {
  it("returns <origin>/items/<id>", () => {
    expect(buildPublicItemUrl({ appUrl: "https://example.com", itemId: "demo-wool-coat" }))
      .toBe("https://example.com/items/demo-wool-coat");
  });

  it("strips trailing slash from appUrl", () => {
    expect(buildPublicItemUrl({ appUrl: "https://example.com/", itemId: "demo-silk-dress" }))
      .toBe("https://example.com/items/demo-silk-dress");
  });

  it("URL-encodes the item ID", () => {
    expect(buildPublicItemUrl({ appUrl: "https://example.com", itemId: "item with spaces" }))
      .toBe("https://example.com/items/item%20with%20spaces");
  });

  it("rejects non-HTTP(S) origins", () => {
    expect(() => buildPublicItemUrl({ appUrl: "ftp://example.com", itemId: "x" }))
      .toThrow(/origin/i);
    expect(() => buildPublicItemUrl({ appUrl: "javascript:alert(1)", itemId: "x" }))
      .toThrow(/origin/i);
  });

  it("rejects blank item IDs", () => {
    expect(() => buildPublicItemUrl({ appUrl: "https://example.com", itemId: "" }))
      .toThrow(/item/i);
    expect(() => buildPublicItemUrl({ appUrl: "https://example.com", itemId: "   " }))
      .toThrow(/item/i);
  });
});
