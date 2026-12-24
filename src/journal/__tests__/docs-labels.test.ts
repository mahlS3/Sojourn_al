import { describe, expect, it } from "vitest";
import { docTitle, expiresLabel } from "../docs";

describe("document labels", () => {
  it("drops the file ending from the name", () => {
    expect(docTitle("Passport.pdf")).toBe("Passport");
    expect(docTitle("Thailand e-visa.png")).toBe("Thailand e-visa");
    expect(docTitle("notes")).toBe("notes");
  });
  it("shows the month a document runs out", () => {
    expect(expiresLabel("2031-03")).toBe("Expires Mar 2031");
    expect(expiresLabel(null)).toBeNull();
    expect(expiresLabel("soon")).toBeNull();
  });
});
