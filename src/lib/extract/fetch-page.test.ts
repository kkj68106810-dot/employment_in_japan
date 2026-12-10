import { describe, expect, it } from "vitest";
import { fetchPublicHtml } from "@/lib/extract/fetch-page";
import { GuardError } from "@/lib/extract/guard";

describe("fetchPublicHtml", () => {
  it("returns a public HTML body", async () => {
    const fetchImpl = async () => new Response("<html><title>Hi</title></html>", { status: 200, headers: { "content-type": "text/html" } });
    const page = await fetchPublicHtml("https://93.184.216.34/job", { fetchImpl });
    expect(page.html).toContain("Hi");
    expect(page.url).toContain("93.184.216.34");
  });

  it("refuses a redirect onto a loopback address", async () => {
    const fetchImpl = async () => new Response(null, { status: 302, headers: { location: "http://127.0.0.1/secret" } });
    await expect(fetchPublicHtml("http://93.184.216.34/start", { fetchImpl })).rejects.toBeInstanceOf(GuardError);
  });

  it("stops when the declared body is too large", async () => {
    const fetchImpl = async () => new Response("nope", { status: 200, headers: { "content-type": "text/html", "content-length": "2000000" } });
    await expect(fetchPublicHtml("https://93.184.216.34/huge", { fetchImpl })).rejects.toThrow(/너무 큽니다/);
  });

  it("treats an auth host as a login wall", async () => {
    const fetchImpl = async () =>
      new Response("<html><title>login</title></html>", { status: 200, headers: { "content-type": "text/html" } });
    await expect(fetchPublicHtml("http://93.184.216.34/login", { fetchImpl })).rejects.toMatchObject({
      loginWall: true,
    });
  });

  it("rejects a non-HTML response", async () => {
    const fetchImpl = async () => new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
    await expect(fetchPublicHtml("https://93.184.216.34/data", { fetchImpl })).rejects.toThrow(/HTML/);
  });
});
