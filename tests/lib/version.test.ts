import { describe, expect, it } from "vitest";
import { appVersion, versionLabel } from "@/lib/version";

describe("version", () => {
  it("reads APP_VERSION and falls back to dev", () => {
    expect(appVersion({ APP_VERSION: "0.1.6" })).toBe("0.1.6");
    expect(appVersion({ APP_VERSION: " " })).toBe("dev");
    expect(appVersion({})).toBe("dev");
  });

  it("prefixes numbered versions with v", () => {
    expect(versionLabel("0.1.6")).toBe("v0.1.6");
    expect(versionLabel("0.1.6-pr.7")).toBe("v0.1.6-pr.7");
    expect(versionLabel("dev")).toBe("dev");
  });
});
