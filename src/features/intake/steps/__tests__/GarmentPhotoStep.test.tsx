import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React, { useReducer } from "react";
import { GarmentPhotoStep } from "../GarmentPhotoStep";
import { makeInitialDraft, intakeReducer } from "../../reducer";
import type { IntakeDraft, IntakeAction } from "../../types";

const mockCreateObjectURL = vi.fn(() => "blob:preview");
const mockRevokeObjectURL = vi.fn();
vi.stubGlobal("URL", { createObjectURL: mockCreateObjectURL, revokeObjectURL: mockRevokeObjectURL });

function Wrapper({ initialDraft }: { initialDraft?: IntakeDraft }) {
  const [draft, dispatch] = useReducer(intakeReducer, initialDraft ?? makeInitialDraft());
  return <GarmentPhotoStep draft={draft} dispatch={dispatch} />;
}

function uploadFile(input: HTMLElement, file: File) {
  Object.defineProperty(input, "files", { value: { 0: file, length: 1, item: () => file }, configurable: true });
  fireEvent.change(input);
}

describe("GarmentPhotoStep", () => {
  beforeEach(() => { mockCreateObjectURL.mockClear(); mockRevokeObjectURL.mockClear(); });

  it("Next is disabled before selecting a file", () => {
    render(<Wrapper />);
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });

  it("valid image enables Next", () => {
    render(<Wrapper />);
    const input = screen.getByTestId("garment-photo-input");
    uploadFile(input, new File(["x"], "coat.jpg", { type: "image/jpeg" }));
    expect(screen.getByRole("button", { name: /next/i })).not.toBeDisabled();
  });

  it("sets a preview URL via createObjectURL", () => {
    render(<Wrapper />);
    const input = screen.getByTestId("garment-photo-input");
    uploadFile(input, new File(["x"], "coat.jpg", { type: "image/jpeg" }));
    expect(mockCreateObjectURL).toHaveBeenCalledOnce();
  });

  it("shows Remove button after selecting a file", () => {
    render(<Wrapper />);
    const input = screen.getByTestId("garment-photo-input");
    uploadFile(input, new File(["x"], "coat.jpg", { type: "image/jpeg" }));
    expect(screen.getByRole("button", { name: /remove/i })).toBeTruthy();
  });

  it("shows demo photo button in fixture-backed mode without photo", () => {
    const draft = { ...makeInitialDraft(), demoFixtureId: "demo-wool-coat" };
    draft.item = { ...draft.item, vtoReferenceImage: "/demo-items/wool-coat.jpg" };
    render(<Wrapper initialDraft={draft} />);
    expect(screen.getByText(/use demo reference/i)).toBeTruthy();
  });
});
