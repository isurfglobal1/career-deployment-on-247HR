import mongoose from "mongoose";

import {
  CONTACT_TYPE_VALUES,
  JOB_STATUS,
  JOB_STATUS_VALUES,
} from "../config/constants.js";

// Schema only. Nothing outside src/repositories may import this file.
const jobSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, immutable: true },
    // Client-generated id that makes "create" idempotent across automatic retries.
    clientRequestId: { type: String, immutable: true, select: false },

    title: { type: String, required: true, trim: true, maxlength: 150 },
    company: { type: String, required: true, trim: true, maxlength: 150 },
    location: { type: String, required: true, trim: true, maxlength: 150 },
    jobType: { type: String, trim: true, default: "", maxlength: 100 },
    workSchedule: { type: String, trim: true, default: "", maxlength: 200 },
    salary: { type: String, trim: true, default: "", maxlength: 150 },
    benefits: { type: String, trim: true, default: "", maxlength: 500 },
    summary: { type: String, trim: true, default: "", maxlength: 3000 },
    responsibilities: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    // Legacy single email: kept so older documents still read; new jobs use `contacts`.
    applicationEmail: { type: String, trim: true, lowercase: true, default: "", maxlength: 254 },
    applicationSubject: { type: String, trim: true, default: "", maxlength: 200 },
    contacts: {
      type: [
        new mongoose.Schema(
          {
            type: { type: String, enum: CONTACT_TYPE_VALUES, required: true },
            value: { type: String, required: true, trim: true, maxlength: 254 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    notes: { type: String, trim: true, default: "", maxlength: 1000 },
    // The raw text the admin pasted, kept so a post can be re-parsed. Never sent publicly.
    sourceText: { type: String, select: false, maxlength: 10000 },

    // Set while the job is pinned to the top of the careers list; null otherwise.
    pinnedAt: { type: Date, default: null },

    status: { type: String, enum: JOB_STATUS_VALUES, default: JOB_STATUS.DRAFT },
  },
  { timestamps: true, strict: true },
);

// Public careers list: filter by status, sort pinned first, then newest. Also serves the pin count.
jobSchema.index({ status: 1, pinnedAt: -1, createdAt: -1, _id: -1 });
// Admin list: newest first, optionally filtered by status; and the unfiltered newest-first view.
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ createdAt: -1 });
jobSchema.index(
  { clientRequestId: 1 },
  { unique: true, partialFilterExpression: { clientRequestId: { $type: "string" } } },
);

export const Job = mongoose.model("Job", jobSchema);
