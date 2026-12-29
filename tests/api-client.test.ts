import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api-client";

describe("apiRequest", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prefixes basePath and serializes plain object bodies as JSON", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: true, id: "abc" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res = await apiRequest<{ ok: boolean; id: string }>("/api/todos/abc", {
      method: "PATCH",
      body: { status: "DONE" },
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/trip-management-dashboard/api/todos/abc");
    expect(init?.method).toBe("PATCH");
    expect(init?.body).toBe(JSON.stringify({ status: "DONE" }));
    expect((init?.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
    expect(res).toEqual({
      ok: true,
      status: 200,
      data: { ok: true, id: "abc" },
      error: null,
    });
  });

  it("passes FormData bodies through without forcing JSON Content-Type", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ imageUrl: "/uploads/test.jpg" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const fd = new FormData();
    fd.append("file", new Blob(["abc"], { type: "image/jpeg" }), "test.jpg");

    const res = await apiRequest<{ imageUrl: string }>("/api/gear/upload", {
      method: "POST",
      body: fd,
    });

    const [, init] = fetchMock.mock.calls[0]!;
    expect(init?.body).toBe(fd);
    expect((init?.headers as Record<string, string>)["Content-Type"]).toBeUndefined();
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.imageUrl).toBe("/uploads/test.jpg");
    }
  });

  it("returns structured error on HTTP failures without throwing", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Invalid URL" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res = await apiRequest("/api/gear/fetch-metadata", {
      method: "POST",
      body: { url: "bad" },
    });

    expect(res).toEqual({
      ok: false,
      status: 400,
      data: null,
      error: "Invalid URL",
    });
    expect(consoleSpy).toHaveBeenCalled();
  });

  it("returns status 0 on network errors without throwing", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Offline"));

    const res = await apiRequest("/api/plans", { method: "PATCH", body: { slug: "master-100n" } });

    expect(res).toEqual({
      ok: false,
      status: 0,
      data: null,
      error: "Offline",
    });
    expect(consoleSpy).toHaveBeenCalled();
  });
});
