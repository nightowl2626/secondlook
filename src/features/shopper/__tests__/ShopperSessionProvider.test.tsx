import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { ShopperSessionProvider } from "../ShopperSessionProvider";
import { useShopperSession } from "../useShopperSession";

const mockCreateObjectURL = vi.fn(() => "blob:mock-url");
const mockRevokeObjectURL = vi.fn();
vi.stubGlobal("URL", {
  createObjectURL: mockCreateObjectURL,
  revokeObjectURL: mockRevokeObjectURL,
});

function Consumer() {
  const { photo, setPhoto, clearPhoto, decisions, setDecision } =
    useShopperSession();
  return (
    <div>
      <span data-testid="photo-status">{photo ? "has-photo" : "no-photo"}</span>
      <span data-testid="preview">{photo?.previewUrl ?? "none"}</span>
      <span data-testid="decision-a">{decisions["item-a"] ?? "none"}</span>
      <span data-testid="decision-b">{decisions["item-b"] ?? "none"}</span>
      <button
        onClick={() => setPhoto(new File(["x"], "me.jpg", { type: "image/jpeg" }))}
      >
        set-photo
      </button>
      <button onClick={clearPhoto}>clear-photo</button>
      <button onClick={() => setDecision("item-a", "fitting-room")}>decide-a</button>
      <button onClick={() => setDecision("item-b", "skip")}>decide-b</button>
    </div>
  );
}

describe("ShopperSessionProvider", () => {
  beforeEach(() => {
    mockCreateObjectURL.mockClear();
    mockRevokeObjectURL.mockClear();
  });

  it("initial photo is null", () => {
    render(
      <ShopperSessionProvider>
        <Consumer />
      </ShopperSessionProvider>
    );
    expect(screen.getByTestId("photo-status").textContent).toBe("no-photo");
  });

  it("setPhoto stores file and creates preview URL", async () => {
    const user = userEvent.setup();
    render(
      <ShopperSessionProvider>
        <Consumer />
      </ShopperSessionProvider>
    );
    await user.click(screen.getByText("set-photo"));
    expect(mockCreateObjectURL).toHaveBeenCalledOnce();
    expect(screen.getByTestId("photo-status").textContent).toBe("has-photo");
    expect(screen.getByTestId("preview").textContent).toBe("blob:mock-url");
  });

  it("replacing a photo revokes the prior object URL", async () => {
    const user = userEvent.setup();
    render(
      <ShopperSessionProvider>
        <Consumer />
      </ShopperSessionProvider>
    );
    await user.click(screen.getByText("set-photo"));
    await user.click(screen.getByText("set-photo"));
    expect(mockRevokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });

  it("clearPhoto revokes the URL and sets photo to null", async () => {
    const user = userEvent.setup();
    render(
      <ShopperSessionProvider>
        <Consumer />
      </ShopperSessionProvider>
    );
    await user.click(screen.getByText("set-photo"));
    await user.click(screen.getByText("clear-photo"));
    expect(mockRevokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
    expect(screen.getByTestId("photo-status").textContent).toBe("no-photo");
  });

  it("decision for item A does not change item B", async () => {
    const user = userEvent.setup();
    render(
      <ShopperSessionProvider>
        <Consumer />
      </ShopperSessionProvider>
    );
    await user.click(screen.getByText("decide-a"));
    expect(screen.getByTestId("decision-a").textContent).toBe("fitting-room");
    expect(screen.getByTestId("decision-b").textContent).toBe("none");
    await user.click(screen.getByText("decide-b"));
    expect(screen.getByTestId("decision-b").textContent).toBe("skip");
    expect(screen.getByTestId("decision-a").textContent).toBe("fitting-room");
  });
});
