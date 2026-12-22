import { describe, expect, it } from "vitest";
import { announcementServerHtml } from "../announcementHtml";

describe("announcementServerHtml", () => {
  it("formats markdown", () => {
    const html = announcementServerHtml("Ο αγώνας **Α** vs **Β** αναβλήθηκε.\n\n[Αγώνες](/matches)", "md");
    expect(html).toContain("<strong>Α</strong>");
    expect(html).toContain('<a href="/matches">Αγώνες</a>');
  });

  it("prints raw HTML inside markdown as text", () => {
    for (const body of [
      "<script>alert(1)</script>",
      "γεια <img src=x onerror=alert(1)> σου",
      "<div onclick=alert(1)>\n\nκείμενο\n\n</div>",
      "`<b>` <svg/onload=alert(1)>",
    ]) {
      expect(announcementServerHtml(body, "md"), body).not.toMatch(/<(script|img|div|svg|b)\b/i);
    }
  });

  it("drops links and images with other schemes, keeping their text", () => {
    for (const href of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "vbscript:x", "&#106;avascript:alert(1)"]) {
      const html = announcementServerHtml(`[κείμενο](${href}) ![εικόνα](${href})`, "md");
      expect(html, href).not.toMatch(/<(a|img)\b/);
      expect(html, href).toContain("κείμενο");
    }
  });

  it("does not let a link title or image alt break out of its attribute", () => {
    const html = announcementServerHtml(
      `[a](https://x.gr '" onmouseover="alert(1)') ![" onerror="alert(1)](https://x.gr/a.png)`,
      "md",
    );
    expect(html).not.toMatch(/" on(mouseover|error)="/);
  });

  it("shows only the text of an HTML body, and escapes plain text", () => {
    expect(announcementServerHtml("<p>Ένα</p><script>x</script>", "html")).not.toMatch(/<(p|script)\b/);
    expect(announcementServerHtml("<b>α</b>\nβ", "plain")).toBe("&lt;b&gt;α&lt;/b&gt;<br/>β");
    expect(announcementServerHtml("α & β", null)).toBe("α &amp; β");
  });
});
