import { describe, expect, it } from "vitest";
import { BASE_PATH, withBasePath } from "@/lib/base-path";

describe("withBasePath subpath helper", () => {
  it("prefixes local API, asset, and upload paths with /trip-management-dashboard", () => {
    expect(BASE_PATH).toBe("/trip-management-dashboard");
    expect(withBasePath("/api/trips")).toBe("/trip-management-dashboard/api/trips");
    expect(withBasePath("/images/destinations/bangkok.png")).toBe(
      "/trip-management-dashboard/images/destinations/bangkok.png",
    );
    expect(withBasePath("/api/gear/uploads/sample.png")).toBe(
      "/trip-management-dashboard/api/gear/uploads/sample.png",
    );
  });

  it("never double-prefixes paths already starting with BASE_PATH", () => {
    expect(withBasePath("/trip-management-dashboard")).toBe("/trip-management-dashboard");
    expect(withBasePath("/trip-management-dashboard/api/trips")).toBe(
      "/trip-management-dashboard/api/trips",
    );
  });

  it("leaves external URLs and data URIs untouched", () => {
    expect(withBasePath("https://cdn.example.com/img.png")).toBe("https://cdn.example.com/img.png");
    expect(withBasePath("http://example.com/a.jpg")).toBe("http://example.com/a.jpg");
    expect(withBasePath("data:image/png;base64,abc")).toBe("data:image/png;base64,abc");
    expect(withBasePath("")).toBe("");
  });
});
