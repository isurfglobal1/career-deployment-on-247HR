import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createJobSchema, pinSchema, updateJobSchema } from "./jobSchemas.js";

const base = { title: "Loan Agent", company: "Acme", location: "Ibadan" };
const parse = (input) => createJobSchema.safeParse({ ...base, ...input });

describe("job validators", () => {
  it("accepts a minimal job with no summary, job type or email", () => {
    assert.equal(parse({}).success, true);
  });

  it("normalises phone numbers to E.164", () => {
    const result = parse({ contacts: [{ type: "phone", value: "+234 909 880 8988" }] });
    assert.equal(result.data.contacts[0].value, "+2349098808988");
  });

  it("rejects malformed phones, including short Nigerian numbers", () => {
    for (const value of ["12", "abc", "+234 12345"]) {
      assert.equal(parse({ contacts: [{ type: "whatsapp", value }] }).success, false, value);
    }
  });

  it("only accepts http(s) links", () => {
    assert.equal(parse({ contacts: [{ type: "url", value: "javascript:alert(1)" }] }).success, false);
    assert.equal(parse({ contacts: [{ type: "url", value: "https://apply.example.com/x" }] }).success, true);
  });

  it("rejects emails with CRLF header injection", () => {
    const result = parse({ contacts: [{ type: "email", value: "a@b.com\r\nBcc: x@y.com" }] });
    assert.equal(result.success, false);
  });

  it("rejects unknown keys, the removed applicationEmail, and unknown contact keys", () => {
    assert.equal(parse({ $where: "1" }).success, false);
    assert.equal(parse({ applicationEmail: "a@b.com" }).success, false);
    assert.equal(parse({ contacts: [{ type: "email", value: "a@b.com", extra: 1 }] }).success, false);
  });

  it("allows at most 10 contacts", () => {
    const contacts = Array.from({ length: 11 }, (_, i) => ({ type: "email", value: `a${i}@b.com` }));
    assert.equal(parse({ contacts }).success, false);
  });

  it("strips HTML from text fields and keeps the readable text", () => {
    assert.equal(parse({ title: "<b>Agent</b><script>x</script>" }).data.title.includes("<"), false);
  });

  it("keeps sourceText and notes as optional extras on update", () => {
    assert.equal(updateJobSchema.safeParse({ ...base, notes: "n", sourceText: "raw" }).success, true);
  });

  it("pinSchema accepts only a boolean", () => {
    assert.equal(pinSchema.safeParse({ pinned: true }).success, true);
    assert.equal(pinSchema.safeParse({ pinned: "yes" }).success, false);
    assert.equal(pinSchema.safeParse({}).success, false);
  });
});
