import { beforeEach, describe, expect, test } from "vitest";
import { displayedRect, fitRect, useWindowStore } from "@/components/desktop/window-store";

beforeEach(() => useWindowStore.setState(useWindowStore.getInitialState(), true));

describe("window management", () => {
  test("fits windows inside the usable viewport", () => {
    expect(fitRect({ x: -10, y: 900, width: 900, height: 900 }, { width: 500, height: 400 }))
      .toEqual({ x: 0, y: 0, width: 500, height: 318 });
  });
  test("opens, focuses, minimizes and restores windows", () => {
    const store = useWindowStore.getState();
    store.setViewport({ width: 1200, height: 800 });
    store.open("projects"); store.open("articles");
    expect(useWindowStore.getState().active).toBe("articles");
    store.minimize("articles");
    expect(useWindowStore.getState().active).toBe("projects");
    store.open("articles");
    expect(useWindowStore.getState().windows.filter(w => w.id === "articles")).toHaveLength(1);
    expect(useWindowStore.getState().active).toBe("articles");
    store.close("articles");
    expect(useWindowStore.getState().active).toBe("projects");
  });
  test("respects visibility and supports snapping and maximizing", () => {
    const store = useWindowStore.getState();
    store.setAllowed(["about", "projects"]); store.open("articles"); store.open("projects");
    expect(useWindowStore.getState().windows.map(w => w.id)).toEqual(["about", "projects"]);
    store.setMode("projects", "left");
    const window = useWindowStore.getState().windows.find(w => w.id === "projects")!;
    expect(displayedRect(window, { width: 1000, height: 700 })).toEqual({ x: 0, y: 0, width: 500, height: 618 });
    store.toggleMaximize("projects");
    expect(useWindowStore.getState().windows.find(w => w.id === "projects")?.mode).toBe("maximized");
    store.toggleMaximize("projects");
    expect(useWindowStore.getState().windows.find(w => w.id === "projects")?.mode).toBe("normal");
    store.setAllowed([]);
    expect(useWindowStore.getState().active).toBeNull();
  });
  test("home and About share one window", () => {
    const store = useWindowStore.getState();
    store.minimize("about");
    store.open("home");
    store.open("about");
    expect(useWindowStore.getState().windows.map(w => w.id)).toEqual(["about"]);
    expect(useWindowStore.getState().active).toBe("about");
  });
  test("ignores repeated viewport measurements", () => {
    const store = useWindowStore.getState();
    store.setViewport({ width: 800, height: 600 });
    const previous = useWindowStore.getState();
    store.setViewport({ width: 800, height: 600 });
    expect(useWindowStore.getState()).toBe(previous);
  });
});