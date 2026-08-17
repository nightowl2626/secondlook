import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React, { useReducer } from "react";
import { TagPreviewStep } from "../TagPreviewStep";
import { makeInitialDraft, intakeReducer } from "../../reducer";
import type { IntakeDraft, IntakeAction } from "../../types";

vi.mock("server-only", () => ({}));
vi.mock("@/components/qr/PrintableItemTag", () => ({
  PrintableItemTag: ({ publicUrl }: { publicUrl: string }) => (
    <div data-testid="qr-tag">{publicUrl}</div>
  ),
}));
vi.mock("@/lib/qr/item-url", () => ({
  buildPublicItemUrl: ({ appUrl, itemId }: { appUrl: string; itemId: string }) =>
    `${appUrl}/items/${itemId}`,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("@/lib/db/inventory-store", () => ({
  saveLocalItem: vi.fn().mockResolvedValue("local-test-id"),
  makeLocalItemId: vi.fn().mockReturnValue("local-test-id"),
}));

function Wrapper({ initialDraft }: { initialDraft?: IntakeDraft }) {
  const [draft, dispatch] = useReducer(intakeReducer, initialDraft ?? makeInitialDraft());
  return <TagPreviewStep draft={draft} dispatch={dispatch} />;
}

describe("TagPreviewStep", () => {
  describe("without NEXT_PUBLIC_APP_URL — non-fixture", () => {
    beforeEach(() => { delete process.env.NEXT_PUBLIC_APP_URL; });

    it("renders QR tag (preview URL)", () => {
      render(<Wrapper />);
      expect(screen.getByTestId("qr-tag")).toBeTruthy();
    });

    it("shows 'Save to inventory' button for non-fixture draft", () => {
      render(<Wrapper />);
      expect(screen.getByRole("button", { name: /save to inventory/i })).toBeTruthy();
    });
  });

  describe("with NEXT_PUBLIC_APP_URL and fixture ID", () => {
    beforeEach(() => { process.env.NEXT_PUBLIC_APP_URL = "https://demo.example.com"; });
    afterEach(() => { delete process.env.NEXT_PUBLIC_APP_URL; });

    const fixturedDraft: IntakeDraft = {
      ...makeInitialDraft(),
      demoFixtureId: "demo-wool-coat",
    };

    it("renders QR tag with live URL for fixture", () => {
      render(<Wrapper initialDraft={fixturedDraft} />);
      expect(screen.getByTestId("qr-tag").textContent).toContain("demo.example.com");
    });

    it("fixture shows 'Back to inventory' not 'Save to inventory'", () => {
      render(<Wrapper initialDraft={fixturedDraft} />);
      expect(screen.getByRole("button", { name: /back to inventory/i })).toBeTruthy();
      expect(screen.queryByRole("button", { name: /save to inventory/i })).toBeNull();
    });
  });

  it("shows consignment summary section", () => {
    render(<Wrapper />);
    expect(screen.getByText(/consignment summary/i)).toBeTruthy();
  });

  it("Back button dispatches PREVIOUS_STEP", () => {
    const dispatch = vi.fn();
    render(<TagPreviewStep draft={makeInitialDraft()} dispatch={dispatch} />);
    fireEvent.click(screen.getByRole("button", { name: /back/i }));
    expect(dispatch).toHaveBeenCalledWith({ type: "PREVIOUS_STEP" });
  });
});
