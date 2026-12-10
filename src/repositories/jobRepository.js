// DATA LAYER. The only place that talks to Mongoose/MongoDB for jobs.
// Services call these functions and get plain objects back (never Mongoose documents).
// Public reads are cached in memory; every write clears the cache.
import mongoose from "mongoose";

import { JOB_STATUS } from "../config/constants.js";
import { env } from "../config/env.js";
import { Job } from "../models/Job.js";
import { createCache } from "../utils/cache.js";

const cache = createCache({ ttlMs: env.CACHE_TTL_SECONDS * 1000 });

/** Lean doc -> API shape (string id, no internals). */
function toDto(doc) {
  if (!doc) return null;
  const { _id, __v, clientRequestId, ...rest } = doc;
  // Older documents only have `applicationEmail`; expose it as a contact so the API is uniform.
  const contacts =
    rest.contacts?.length || !rest.applicationEmail
      ? (rest.contacts ?? [])
      : [{ type: "email", value: rest.applicationEmail }];
  return { id: String(_id), ...rest, contacts, pinnedAt: rest.pinnedAt ?? null };
}

const toDtos = (docs) => docs.map(toDto);

// ----- cached public reads -----

export const findPublished = () =>
  cache.wrap("published", async () =>
    toDtos(
      await Job.find({ status: JOB_STATUS.PUBLISHED })
        // Pinned first (most recently pinned on top); missing and null pins compare equal.
        .sort({ pinnedAt: -1, createdAt: -1, _id: -1 })
        .limit(500)
        .lean(),
    ),
  );

/** Any status; the service decides what to show for drafts/expired. */
export const findBySlug = (slug) =>
  cache.wrap(`slug:${slug}`, async () => toDto(await Job.findOne({ slug }).lean()));

// ----- uncached admin reads -----

export const findAll = async ({ status } = {}) =>
  toDtos(await Job.find(status ? { status } : {}).sort({ createdAt: -1 }).lean());

export const findById = async (id) => toDto(await Job.findById(id).select("+sourceText").lean());

export const countPinned = () =>
  // `sanitizeFilter` (see config/db.js) would turn a bare `$type` into a literal match, so this
  // filter, which is built here and contains no user input, is marked trusted.
  Job.countDocuments({
    status: JOB_STATUS.PUBLISHED,
    pinnedAt: mongoose.trusted({ $type: "date" }),
  });

export const findByClientRequestId = async (clientRequestId) =>
  toDto(await Job.findOne({ clientRequestId }).lean());

export const slugExists = async (slug) => (await Job.exists({ slug })) !== null;

// ----- writes (each one invalidates the cache) -----

export async function create(data) {
  try {
    const doc = await Job.create(data);
    return toDto(doc.toObject());
  } finally {
    cache.clear();
  }
}

export async function updateById(id, data) {
  try {
    return toDto(
      await Job.findByIdAndUpdate(id, { $set: data }, { returnDocument: "after", runValidators: true }).lean(),
    );
  } finally {
    cache.clear();
  }
}

export const setStatus = (id, status) =>
  // A job that leaves "published" loses its pin so re-publishing never revives a stale one.
  updateById(id, status === JOB_STATUS.PUBLISHED ? { status } : { status, pinnedAt: null });

export const setPinned = (id, pinned) => updateById(id, { pinnedAt: pinned ? new Date() : null });

export async function deleteById(id) {
  try {
    return toDto(await Job.findByIdAndDelete(id).lean());
  } finally {
    cache.clear();
  }
}

export const clearCache = () => cache.clear();
