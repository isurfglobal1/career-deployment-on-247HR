import { z } from "zod";

import { JOB_STATUS_VALUES } from "../config/constants.js";
import { contact, lines, objectId, optionalMultiline, slug, text } from "./fields.js";

// strictObject: unknown keys are rejected, so nothing unexpected can reach the database.
const editable = {
  title: text(150),
  company: text(150),
  location: text(150),
  jobType: text(100, { required: false }),
  workSchedule: text(200, { required: false }),
  salary: text(150, { required: false }),
  benefits: text(500, { required: false }),
  summary: optionalMultiline(3000).optional(),
  responsibilities: lines().optional(),
  requirements: lines().optional(),
  contacts: z.array(contact).max(10, "At most 10 contacts").optional(),
  notes: optionalMultiline(1000).optional(),
  // Raw pasted post, kept for re-parsing.
  sourceText: optionalMultiline(10000).optional(),
  applicationSubject: text(200, { required: false }),
  status: z.enum(JOB_STATUS_VALUES).optional(),
};

export const createJobSchema = z.strictObject({
  ...editable,
  // Lets the client retry a create without producing a duplicate job.
  clientRequestId: z.uuid().optional(),
});

// Full edit: required fields stay required; omitted optional fields are left untouched.
export const updateJobSchema = z.strictObject(editable);

export const pinSchema = z.strictObject({ pinned: z.boolean() });

export const statusSchema = z.strictObject({ status: z.enum(JOB_STATUS_VALUES) });

export const listQuerySchema = z.strictObject({ status: z.enum(JOB_STATUS_VALUES).optional() });

export const idParamSchema = z.strictObject({ id: objectId });
export const slugParamSchema = z.strictObject({ slug });
