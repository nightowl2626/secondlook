import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React, { useReducer } from "react";
import { ItemDetailsStep } from "../ItemDetailsStep";
import { makeInitialDraft, intakeReducer } from "../../reducer";
import type { IntakeDraft, IntakeAction } from "../../types";

function Wrapper() {
  const [draft, dispatch] = useReducer(intakeReducer, makeInitialDraft());
  return <ItemDetailsStep draft={draft} dispatch={dispatch} />;
}

function makeAnalysisDraft(overrides: Partial<IntakeDraft["itemAnalysis"]> = {}): IntakeDraft {
  return {
    ...makeInitialDraft(),
    itemAnalysis: { ...makeInitialDraft().itemAnalysis, ...overrides },
  };
}

describe("ItemDetailsStep", () => {
  it("shows flat-measurement guidance copy", () => {
    render(<Wrapper />);
    expect(
      screen.getByText(/measure the garment laid flat/i)
    ).toBeTruthy();
    expect(
      screen.getByText(/flat widths/i)
    ).toBeTruthy();
  });

  it("labels chest as Chest (flat)", () => {
    render(<Wrapper />);
    expect(screen.getByText(/chest \(flat\)/i)).toBeTruthy();
  });

  it("labels waist as Waist (flat)", () => {
    render(<Wrapper />);
    expect(screen.getByText(/waist \(flat\)/i)).toBeTruthy();
  });

  it("labels hips as Hips (flat)", () => {
    render(<Wrapper />);
    expect(screen.getByText(/hips \(flat\)/i)).toBeTruthy();
  });

  it("shows analyzing banner when analysis is in progress", () => {
    const dispatch = vi.fn();
    const draft = makeAnalysisDraft({ status: "analyzing" });
    render(<ItemDetailsStep draft={draft} dispatch={dispatch} />);
    expect(screen.getByText(/detecting obvious item details/i)).toBeTruthy();
  });

  it("shows success banner with applied fields", () => {
    const dispatch = vi.fn();
    const draft: IntakeDraft = {
      ...makeAnalysisDraft({ status: "success", appliedFields: ["name", "color", "category"] }),
      item: {
        ...makeInitialDraft().item,
        name: "Wool Coat",
        color: "navy",
        category: "coat",
      },
    };
    render(<ItemDetailsStep draft={draft} dispatch={dispatch} />);
    expect(screen.getByText(/ai filled some obvious details/i)).toBeTruthy();
  });

  it("marks fields that were auto-filled with AI badge", () => {
    const dispatch = vi.fn();
    const draft: IntakeDraft = {
      ...makeAnalysisDraft({ status: "success", appliedFields: ["name", "color", "category"] }),
      item: {
        ...makeInitialDraft().item,
        name: "Wool Coat",
        color: "navy",
        category: "coat",
      },
    };
    render(<ItemDetailsStep draft={draft} dispatch={dispatch} />);
    const badges = screen.getAllByText("AI suggested");
    expect(badges.length).toBe(3);
  });

  it("does not block manual entry while analysis failed", () => {
    const dispatch = vi.fn();
    const draft = makeAnalysisDraft({ status: "error", error: "Could not detect item details from this photo." });
    render(<ItemDetailsStep draft={draft} dispatch={dispatch} />);
    const nameInput = screen.getByPlaceholderText(/wool coat/i);
    expect(nameInput).not.toBeDisabled();
  });

  it("shows error banner with retry button", () => {
    const dispatch = vi.fn();
    const draft = makeAnalysisDraft({ status: "error", error: "Could not detect item details from this photo." });
    render(<ItemDetailsStep draft={draft} dispatch={dispatch} />);
    expect(screen.getByText(/could not detect item details/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /retry analysis/i })).toBeTruthy();
  });

  it("dispatches ITEM_ANALYSIS_RETRY from the error banner", () => {
    const dispatch = vi.fn();
    const draft = makeAnalysisDraft({ status: "error", error: "Could not detect item details from this photo." });
    render(<ItemDetailsStep draft={draft} dispatch={dispatch} />);
    fireEvent.click(screen.getByRole("button", { name: /retry analysis/i }));
    expect(dispatch).toHaveBeenCalledWith({ type: "ITEM_ANALYSIS_RETRY" });
  });

  it("shows no-confidence message on success with zero applied fields", () => {
    const dispatch = vi.fn();
    const draft = makeAnalysisDraft({ status: "success", appliedFields: [] });
    render(<ItemDetailsStep draft={draft} dispatch={dispatch} />);
    expect(screen.getByText(/no high-confidence details/i)).toBeTruthy();
  });
});
