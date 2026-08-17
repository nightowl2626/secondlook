import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { RackProvider } from "../RackProvider";
import { useRack } from "../useRack";

function Counter() {
  const { state, addItem, removeItem, setDecision, retryItem, clearRack } = useRack();
  return (
    <div>
      <span data-testid="count">{state.itemIds.length}</span>
      <span data-testid="running">{String(state.running)}</span>
      <button onClick={() => addItem("a")}>add-a</button>
      <button onClick={() => addItem("b")}>add-b</button>
      <button onClick={() => addItem("a")}>add-a-again</button>
      <button onClick={() => removeItem("a")}>remove-a</button>
      <button onClick={() => setDecision("a", "fitting-room")}>decide-a</button>
      <button onClick={() => retryItem("a")}>retry-a</button>
      <button onClick={clearRack}>clear</button>
      {state.itemIds.map((id) => (
        <span key={id} data-testid={`item-${id}`}>
          {state.byItemId[id].status}
          {state.byItemId[id].decision ? `|${state.byItemId[id].decision}` : ""}
        </span>
      ))}
    </div>
  );
}

function Wrapper() {
  return <RackProvider><Counter /></RackProvider>;
}

describe("RackProvider", () => {
  it("starts empty", () => {
    render(<Wrapper />);
    expect(screen.getByTestId("count").textContent).toBe("0");
  });

  it("addItem shows item with queued status", () => {
    render(<Wrapper />);
    fireEvent.click(screen.getByText("add-a"));
    expect(screen.getByTestId("count").textContent).toBe("1");
    expect(screen.getByTestId("item-a").textContent).toContain("queued");
  });

  it("duplicate add is idempotent", () => {
    render(<Wrapper />);
    fireEvent.click(screen.getByText("add-a"));
    fireEvent.click(screen.getByText("add-a-again"));
    expect(screen.getByTestId("count").textContent).toBe("1");
  });

  it("removeItem removes only that item", () => {
    render(<Wrapper />);
    fireEvent.click(screen.getByText("add-a"));
    fireEvent.click(screen.getByText("add-b"));
    fireEvent.click(screen.getByText("remove-a"));
    expect(screen.getByTestId("count").textContent).toBe("1");
    expect(screen.queryByTestId("item-a")).toBeNull();
    expect(screen.getByTestId("item-b")).toBeTruthy();
  });

  it("clearRack empties everything", () => {
    render(<Wrapper />);
    fireEvent.click(screen.getByText("add-a"));
    fireEvent.click(screen.getByText("add-b"));
    fireEvent.click(screen.getByText("clear"));
    expect(screen.getByTestId("count").textContent).toBe("0");
  });

  it("setDecision updates decision without losing status", () => {
    render(<Wrapper />);
    fireEvent.click(screen.getByText("add-a"));
    fireEvent.click(screen.getByText("decide-a"));
    expect(screen.getByTestId("item-a").textContent).toContain("fitting-room");
    expect(screen.getByTestId("item-a").textContent).toContain("queued");
  });
});
