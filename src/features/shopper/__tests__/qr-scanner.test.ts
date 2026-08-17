import { describe, it, expect } from "vitest";

function parseSecondLookItemId(text: string): string | null {
  try {
    const url = new URL(text);
    const match = url.pathname.match(/^\/items\/(.+)$/);
    if (match) return match[1];
  } catch {
    const match = text.match(/\/items\/([^/?#]+)/);
    if (match) return match[1];
  }
  return null;
}

describe("QR scanner URL parsing", () => {
  it("parses full URL with seeded item ID", () => {
    expect(parseSecondLookItemId("https://demo.example.com/items/demo-wool-coat"))
      .toBe("demo-wool-coat");
  });

  it("parses full URL with local item ID", () => {
    expect(parseSecondLookItemId("https://demo.example.com/items/local-abc-123"))
      .toBe("local-abc-123");
  });

  it("parses URL on different hostname", () => {
    expect(parseSecondLookItemId("https://secondlook.app/items/demo-silk-dress"))
      .toBe("demo-silk-dress");
  });

  it("returns null for unrelated URL", () => {
    expect(parseSecondLookItemId("https://google.com/search?q=coat")).toBeNull();
  });

  it("returns null for non-URL text", () => {
    expect(parseSecondLookItemId("Hello World")).toBeNull();
  });

  it("returns null for URL without /items/ path", () => {
    expect(parseSecondLookItemId("https://demo.example.com/shopkeeper")).toBeNull();
  });

  it("parses URL with query string but preserves item ID", () => {
    expect(parseSecondLookItemId("https://demo.example.com/items/demo-knit-cardigan?ref=qr"))
      .toBe("demo-knit-cardigan");
  });
});
