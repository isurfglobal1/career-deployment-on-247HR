import assert from "node:assert/strict";
import { beforeEach, describe, it, mock } from "node:test";

// The repository is replaced so these tests never touch a database.
const repo = {
  findById: mock.fn(),
  countPinned: mock.fn(),
  setPinned: mock.fn(async (id, pinned) => ({ id, pinnedAt: pinned ? "now" : null })),
  updateById: mock.fn(async (id, data) => ({ id, ...data })),
  setStatus: mock.fn(),
  create: mock.fn(async (data) => ({ id: "1", ...data })),
  findByClientRequestId: mock.fn(async () => null),
  slugExists: mock.fn(async () => false),
};
mock.module("../repositories/jobRepository.js", { exports: repo });

const jobService = await import("./jobService.js");
const { MAX_PINNED_JOBS } = await import("../config/constants.js");

const job = (over = {}) => ({ id: "1", status: "published", pinnedAt: null, ...over });
const reject = (promise, code, status) =>
  assert.rejects(promise, (e) => e.code === code && e.status === status);

describe("jobService.setPinned", () => {
  beforeEach(() => {
    for (const fn of Object.values(repo)) fn.mock.resetCalls();
    repo.countPinned.mock.mockImplementation(async () => 0);
  });

  it("pins a published job", async () => {
    repo.findById.mock.mockImplementation(async () => job());
    const result = await jobService.setPinned("1", true);
    assert.equal(result.pinnedAt, "now");
    assert.equal(repo.setPinned.mock.callCount(), 1);
  });

  it("refuses to pin a draft or expired job (409)", async () => {
    for (const status of ["draft", "expired"]) {
      repo.findById.mock.mockImplementation(async () => job({ status }));
      await reject(jobService.setPinned("1", true), "JOB_NOT_PUBLISHED", 409);
    }
    assert.equal(repo.setPinned.mock.callCount(), 0);
  });

  it("refuses a pin past the limit (409) and mentions the limit of 5", async () => {
    assert.equal(MAX_PINNED_JOBS, 5);
    repo.findById.mock.mockImplementation(async () => job());
    repo.countPinned.mock.mockImplementation(async () => MAX_PINNED_JOBS);
    await assert.rejects(jobService.setPinned("1", true), (e) => {
      return e.code === "PIN_LIMIT_REACHED" && e.status === 409 && e.message.includes("5");
    });
    assert.equal(repo.setPinned.mock.callCount(), 0);
  });

  it("allows the 5th pin", async () => {
    repo.findById.mock.mockImplementation(async () => job());
    repo.countPinned.mock.mockImplementation(async () => MAX_PINNED_JOBS - 1);
    await jobService.setPinned("1", true);
    assert.equal(repo.setPinned.mock.callCount(), 1);
  });

  it("pinning an already pinned job changes nothing, even at the limit", async () => {
    repo.findById.mock.mockImplementation(async () => job({ pinnedAt: "earlier" }));
    repo.countPinned.mock.mockImplementation(async () => MAX_PINNED_JOBS);
    const result = await jobService.setPinned("1", true);
    assert.equal(result.pinnedAt, "earlier");
    assert.equal(repo.setPinned.mock.callCount(), 0);
  });

  it("unpins without checking the limit", async () => {
    repo.findById.mock.mockImplementation(async () => job({ pinnedAt: "earlier" }));
    const result = await jobService.setPinned("1", false);
    assert.equal(result.pinnedAt, null);
  });

  it("404s for an unknown job", async () => {
    repo.findById.mock.mockImplementation(async () => null);
    await reject(jobService.setPinned("1", true), "JOB_NOT_FOUND", 404);
  });
});

describe("jobService.update / create", () => {
  beforeEach(() => {
    repo.updateById.mock.resetCalls();
    repo.create.mock.resetCalls();
  });

  it("clears the pin when an update moves a job away from published", async () => {
    await jobService.update("1", { status: "expired" });
    assert.deepEqual(repo.updateById.mock.calls[0].arguments[1], { status: "expired", pinnedAt: null });
  });

  it("leaves the pin alone when staying published or when status is untouched", async () => {
    await jobService.update("1", { status: "published" });
    await jobService.update("1", { title: "New" });
    assert.equal("pinnedAt" in repo.updateById.mock.calls[0].arguments[1], false);
    assert.equal("pinnedAt" in repo.updateById.mock.calls[1].arguments[1], false);
  });

  it("creates with the default email contact when none is given", async () => {
    await jobService.create({ title: "Agent", company: "Acme", location: "Ibadan" });
    const data = repo.create.mock.calls[0].arguments[0];
    assert.equal(data.contacts.length, 1);
    assert.equal(data.contacts[0].type, "email");
  });

  it("keeps the contacts it is given instead of adding the default", async () => {
    const contacts = [{ type: "phone", value: "+2349098808988" }];
    await jobService.create({ title: "Agent", company: "Acme", location: "Ibadan", contacts });
    assert.deepEqual(repo.create.mock.calls[0].arguments[0].contacts, contacts);
  });
});
