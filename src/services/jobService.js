import { CONTACT_TYPE, JOB_STATUS, MAX_PINNED_JOBS } from "../config/constants.js";
import { env } from "../config/env.js";
import * as jobRepository from "../repositories/jobRepository.js";
import { conflict, gone, notFound } from "../utils/AppError.js";
import { slugify } from "../utils/sanitize.js";

const MAX_SLUG_ATTEMPTS = 5;
const isDuplicateKey = (error) => error?.code === 11000;

// ----- public -----

export const listPublished = () => jobRepository.findPublished();

export async function getPublishedBySlug(slug) {
  const job = await jobRepository.findBySlug(slug);
  // Drafts are never revealed, even by guessing the slug.
  if (!job || job.status === JOB_STATUS.DRAFT) throw notFound("Job not found", "JOB_NOT_FOUND");
  if (job.status === JOB_STATUS.EXPIRED) {
    throw gone("This position is no longer accepting applications.", "JOB_EXPIRED");
  }
  return job;
}

// ----- admin -----

export const listAll = (filter) => jobRepository.findAll(filter);

export async function getById(id) {
  const job = await jobRepository.findById(id);
  if (!job) throw notFound("Job not found", "JOB_NOT_FOUND");
  return job;
}

async function availableSlug(title, attempt) {
  const root = slugify(title) || "job";
  if (attempt === 0 && !(await jobRepository.slugExists(root))) return root;
  // Collision (or lost a race): add a short random suffix.
  return `${root}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Idempotent when `clientRequestId` is supplied: a retried request returns the same job. */
export async function create(input) {
  const { clientRequestId, ...fields } = input;

  if (clientRequestId) {
    const existing = await jobRepository.findByClientRequestId(clientRequestId);
    if (existing) return existing;
  }

  const data = {
    ...fields,
    // At least one way to apply: fall back to the configured default address.
    contacts: fields.contacts?.length
      ? fields.contacts
      : [{ type: CONTACT_TYPE.EMAIL, value: env.DEFAULT_APPLICATION_EMAIL }],
    applicationSubject: fields.applicationSubject || fields.title,
    ...(clientRequestId && { clientRequestId }),
  };

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
    try {
      return await jobRepository.create({ ...data, slug: await availableSlug(fields.title, attempt) });
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      // Same request arrived twice at once: return the winner.
      if (clientRequestId) {
        const existing = await jobRepository.findByClientRequestId(clientRequestId);
        if (existing) return existing;
      }
      // Otherwise it was a slug collision; loop and pick a new slug.
    }
  }
  throw new Error("Could not allocate a unique slug");
}

export async function update(id, input) {
  // Leaving "published" also drops the pin.
  const data =
    input.status && input.status !== JOB_STATUS.PUBLISHED ? { ...input, pinnedAt: null } : input;
  const job = await jobRepository.updateById(id, data);
  if (!job) throw notFound("Job not found", "JOB_NOT_FOUND");
  return job;
}

export async function setStatus(id, status) {
  const job = await jobRepository.setStatus(id, status);
  if (!job) throw notFound("Job not found", "JOB_NOT_FOUND");
  return job;
}

export async function setPinned(id, pinned) {
  const job = await getById(id);
  if (pinned && job.pinnedAt) return job;
  if (pinned) {
    if (job.status !== JOB_STATUS.PUBLISHED) {
      throw conflict("Only published jobs can be pinned.", "JOB_NOT_PUBLISHED");
    }
    if ((await jobRepository.countPinned()) >= MAX_PINNED_JOBS) {
      throw conflict(
        `You can pin at most ${MAX_PINNED_JOBS} jobs. Unpin one first.`,
        "PIN_LIMIT_REACHED",
      );
    }
  }
  return jobRepository.setPinned(id, pinned);
}

export async function remove(id) {
  const job = await jobRepository.deleteById(id);
  if (!job) throw notFound("Job not found", "JOB_NOT_FOUND");
}
