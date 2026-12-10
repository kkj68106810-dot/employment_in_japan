import { describe, expect, it } from "vitest";
import { assertPublicHttpUrl, GuardError, isAuthUrl, isBlockedAddress } from "@/lib/extract/guard";

describe("fetch guard", () => {
  it("accepts public http and https URLs", () => {
    expect(assertPublicHttpUrl("https://example.com/jobs/1").hostname).toBe("example.com");
    expect(assertPublicHttpUrl("http://93.184.216.34/job").hostname).toBe("93.184.216.34");
  });

  it("rejects non-http, credentials, and local or private targets", () => {
    const rejected = [
      "ftp://example.com/job",
      "javascript:alert(1)",
      "https://user:pass@example.com/job",
      "http://localhost/job",
      "http://127.0.0.1/job",
      "http://10.1.2.3/job",
      "http://192.168.0.8/job",
      "http://172.16.0.4/job",
      "http://169.254.169.254/latest",
      "http://[::1]/job",
      "",
      "not a url",
    ];
    for (const raw of rejected) {
      expect(() => assertPublicHttpUrl(raw), raw).toThrow(GuardError);
    }
  });

  it("recognizes login and auth hosts as walls", () => {
    expect(isAuthUrl("https://www.bizreach.jp/login")).toBe(true);
    expect(isAuthUrl("https://auth.id.bizreach.jp/authorize")).toBe(true);
    expect(isAuthUrl("https://id.bizreach.jp/error/400")).toBe(true);
    expect(isAuthUrl("https://japan-dev.com/jobs/example")).toBe(false);
  });

  it("blocks metadata and link-local addresses", () => {
    expect(isBlockedAddress("169.254.169.254")).toBe(true);
    expect(isBlockedAddress("fe80::1")).toBe(true);
    expect(isBlockedAddress("8.8.8.8")).toBe(false);
  });
});
