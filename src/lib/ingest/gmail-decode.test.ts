import { describe, expect, it } from "vitest";
import { decodeGmailMessage } from "@/lib/ingest/gmail-decode";
import { parseMail } from "@/lib/ingest/parse-mail";

describe("gmail message decode", () => {
  it("reads headers, a base64url plain body, and an html link", () => {
    const plain = Buffer.from("会社名: 株式会社Fixture North\n職種: SRE\n年収: 800万円以上\n", "utf8").toString("base64url");
    const html = Buffer.from('<a href="https://lapras.com/messages/fixture-north-1">open</a>', "utf8").toString("base64url");
    const mail = decodeGmailMessage({
      id: "msg-fixture-1",
      internalDate: "1764811800000",
      payload: {
        mimeType: "multipart/alternative",
        headers: [
          { name: "From", value: "LAPRAS <noreply@lapras.com>" },
          { name: "Subject", value: "【LAPRAS】株式会社Fixture Northからスカウトが届きました" },
          { name: "Date", value: "Thu, 04 Dec 2026 09:30:00 +0900" },
        ],
        parts: [
          { mimeType: "text/plain", body: { data: plain } },
          { mimeType: "text/html", body: { data: html } },
        ],
      },
    });

    expect(mail.messageId).toBe("msg-fixture-1");
    expect(mail.fromEmail).toBe("noreply@lapras.com");
    expect(mail.links).toContain("https://lapras.com/messages/fixture-north-1");
    const parsed = parseMail(mail);
    expect(parsed.parser).toBe("lapras");
    expect(parsed.jobs[0]?.companyName).toBe("株式会社Fixture North");
    expect(parsed.jobs[0]?.position).toBe("SRE");
    expect(parsed.jobs[0]?.url).toContain("lapras.com");
  });
});
