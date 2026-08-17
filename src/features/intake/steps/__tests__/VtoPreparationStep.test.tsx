import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import React, { useReducer } from "react";
import { VtoPreparationStep } from "../VtoPreparationStep";
import { makeInitialDraft, intakeReducer } from "../../reducer";
import type { IntakeDraft, IntakeAction, LocalReadiness } from "../../types";

vi.mock("../../readiness", () => ({
  evaluateLocalReadiness: vi.fn(() => ({
    status: "ready",
    checks: { imagePresent: true, supportedType: true, underSizeLimit: true, usableDimensions: true, categorySelected: true },
    message: "Input checks passed — ready for VTO.",
  })),
  getImageFacts: vi.fn(async () => ({ type: "image/jpeg", size: 1000, width: 1200, height: 1600 })),
}));

function Wrapper({ readiness }: { readiness?: LocalReadiness }) {
  const initial: IntakeDraft = {
    ...makeInitialDraft(),
    step: "readiness",
    photo: new File(["x"], "coat.jpg", { type: "image/jpeg" }),
    readiness: readiness ?? makeInitialDraft().readiness,
  };
  const [draft, dispatch] = useReducer(intakeReducer, initial);
  return <VtoPreparationStep draft={draft} dispatch={dispatch} />;
}

describe("VtoPreparationStep", () => {
  it("shows garment category radio buttons", () => {
    render(<Wrapper />);
    expect(screen.getByLabelText(/upper body/i)).toBeTruthy();
    expect(screen.getByLabelText(/lower body/i)).toBeTruthy();
    expect(screen.getByLabelText(/full body/i)).toBeTruthy();
  });

  it("does not render false YouCam validation phrases", () => {
    const readyReadiness: LocalReadiness = {
      status: "ready",
      checks: { imagePresent: true, supportedType: true, underSizeLimit: true, usableDimensions: true, categorySelected: true },
      message: "Input checks passed — ready for VTO.",
    };
    render(<Wrapper readiness={readyReadiness} />);
    expect(screen.queryByText(/validated by youcam/i)).toBeNull();
    expect(screen.queryByText(/youcam test passed/i)).toBeNull();
    expect(screen.queryByText(/tested with youcam/i)).toBeNull();
  });

  it("shows retake message when not ready", () => {
    const retakeReadiness: LocalReadiness = {
      status: "retake",
      checks: { imagePresent: true, supportedType: false, underSizeLimit: true, usableDimensions: true, categorySelected: true },
    };
    render(<Wrapper readiness={retakeReadiness} />);
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("Next is disabled when readiness is not ready", () => {
    render(<Wrapper />);
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });
});
