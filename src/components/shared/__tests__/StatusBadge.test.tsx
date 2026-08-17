import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusBadge } from "../StatusBadge";

describe("StatusBadge — VTO variant", () => {
  it("shows VTO Ready text for ready state", () => {
    render(<StatusBadge variant="vto" status="ready" />);
    expect(screen.getByText("VTO Ready")).toBeInTheDocument();
  });

  it("shows distinct text for retake state", () => {
    render(<StatusBadge variant="vto" status="retake" />);
    expect(screen.getByText("Retake needed")).toBeInTheDocument();
  });

  it("shows distinct text for checking state", () => {
    render(<StatusBadge variant="vto" status="checking" />);
    expect(screen.getByText("Checking…")).toBeInTheDocument();
  });

  it("shows distinct text for unchecked state", () => {
    render(<StatusBadge variant="vto" status="unchecked" />);
    expect(screen.getByText("Not validated")).toBeInTheDocument();
  });
});

describe("StatusBadge — inventory variant", () => {
  it("shows In stock text", () => {
    render(<StatusBadge variant="inventory" status="in-stock" />);
    expect(screen.getByText("In stock")).toBeInTheDocument();
  });

  it("shows Sold text", () => {
    render(<StatusBadge variant="inventory" status="sold" />);
    expect(screen.getByText("Sold")).toBeInTheDocument();
  });

  it("all four states render distinct, accessible text", () => {
    const statuses = ["in-stock", "reserved", "sold", "returned"] as const;
    const labels = statuses.map((s) => {
      const { unmount, container } = render(
        <StatusBadge variant="inventory" status={s} />
      );
      const text = container.textContent;
      unmount();
      return text;
    });
    expect(new Set(labels).size).toBe(4);
  });
});
