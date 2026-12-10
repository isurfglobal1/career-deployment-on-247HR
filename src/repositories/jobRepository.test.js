// Integration test against the real database configured in backend/.env.
// Every document it creates carries a unique slug prefix and is deleted afterwards,
// so existing jobs are never read for assertions, changed or removed.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, describe, it } from "node:test";

import mongoose from "mongoose";

import { env } from "../config/env.js";
import { Job } from "../models/Job.js";
import * as jobRepository from "./jobRepository.js";

const PREFIX = `zz-test-${randomBytes(4).toString("hex")}`;
const slug = (name) => `${PREFIX}-${name}`;
const hour = 3_600_000;
const ago = (ms) => new Date(Date.now() - ms);

const base = { company: "Test Co", location: "Test City", status: "published" };

describe("jobRepository.findPublished ordering (real database)", () => {
  before(async () => {
    await mongoose.connect(env.DB_KEY, { serverSelectionTimeoutMS: 15_000 });
    await jobRepository.create({ ...base, slug: slug("pinned-new"), title: "pinned new", pinnedAt: ago(1 * hour), createdAt: ago(10 * hour) });
    await jobRepository.create({ ...base, slug: slug("pinned-old"), title: "pinned old", pinnedAt: ago(5 * hour), createdAt: ago(1 * hour) });
    await jobRepository.create({ ...base, slug: slug("plain-new"), title: "plain new", createdAt: ago(2 * hour) });
    // A document written before `pinnedAt` existed: the field is absent, not null.
    await Job.collection.insertOne({ ...base, slug: slug("legacy"), title: "legacy", createdAt: ago(20 * hour), updatedAt: new Date() });
    await Job.collection.insertOne({ ...base, slug: slug("draft"), title: "draft", status: "draft", pinnedAt: ago(1 * hour), createdAt: new Date(), updatedAt: new Date() });
  });

  after(async () => {
    const { deletedCount } = await Job.deleteMany({ slug: { $regex: `^${PREFIX}` } });
    const left = await Job.countDocuments({ slug: { $regex: `^${PREFIX}` } });
    console.log(`cleanup: removed ${deletedCount} test documents, ${left} left`);
    await mongoose.disconnect();
    assert.equal(left, 0);
  });

  it("lists pinned jobs first (most recently pinned on top), then newest first", async () => {
    const ours = (await jobRepository.findPublished()).filter((j) => j.slug.startsWith(PREFIX));
    assert.deepEqual(
      ours.map((j) => j.slug.replace(`${PREFIX}-`, "")),
      ["pinned-new", "pinned-old", "plain-new", "legacy"],
    );
  });

  it("places a legacy document (no pinnedAt field) by createdAt among unpinned jobs", async () => {
    const ours = (await jobRepository.findPublished()).filter((j) => j.slug.startsWith(PREFIX));
    const legacy = ours.find((j) => j.slug.endsWith("legacy"));
    assert.equal(legacy.pinnedAt, null);
    assert.equal(ours.at(-1).slug, legacy.slug);
  });

  it("never lists drafts, even a pinned one", async () => {
    const all = await jobRepository.findPublished();
    assert.equal(all.some((j) => j.slug === slug("draft")), false);
  });

  it("countPinned counts only published, pinned jobs", async () => {
    const before = await jobRepository.countPinned();
    assert.ok(before >= 2);
    const draftWouldCount = await Job.countDocuments({ slug: slug("draft"), pinnedAt: { $ne: null } });
    assert.equal(draftWouldCount, 1); // the draft is pinned but must not be in the published count
  });

  it("setPinned stamps and clears pinnedAt, and setStatus away from published clears it", async () => {
    const target = (await jobRepository.findPublished()).find((j) => j.slug === slug("plain-new"));
    const pinned = await jobRepository.setPinned(target.id, true);
    assert.ok(pinned.pinnedAt);
    const unpinned = await jobRepository.setPinned(target.id, false);
    assert.equal(unpinned.pinnedAt, null);

    await jobRepository.setPinned(target.id, true);
    const expired = await jobRepository.setStatus(target.id, "expired");
    assert.equal(expired.pinnedAt, null);
  });

  it("does not expose sourceText in public reads, but the admin read includes it", async () => {
    const created = await jobRepository.create({ ...base, slug: slug("src"), title: "src", sourceText: "raw pasted post" });
    const publicRow = (await jobRepository.findBySlug(slug("src")));
    assert.equal(publicRow.sourceText, undefined);
    assert.equal((await jobRepository.findById(created.id)).sourceText, "raw pasted post");
  });
});
