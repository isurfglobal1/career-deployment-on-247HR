// Imports the original hard-coded Finance Assistant posting as a published job.
// Safe to run more than once (idempotent through clientRequestId).
import "../src/config/env.js";

import mongoose from "mongoose";

import { env } from "../src/config/env.js";
import * as jobService from "../src/services/jobService.js";

await mongoose.connect(env.DB_KEY, { serverSelectionTimeoutMS: 10_000 });

const job = await jobService.create({
  clientRequestId: "seed-finance-assistant",
  status: "published",
  title: "Finance Assistant",
  company: "Betterlending Company Limited",
  location: "Ikeja, Lagos",
  jobType: "Full-time (onsite)",
  workSchedule: "Monday-Friday, 9:00 AM-5:30 PM",
  salary: "₦120,000 monthly",
  benefits: "Transport allowance, food allowance and punctuality bonus",
  summary:
    "IsurfGlobal Services Limited is recruiting on behalf of Betterlending Company Limited, a fintech company, for a Finance Assistant.",
  responsibilities: [
    "Record daily receipts and payments accurately in the financial system.",
    "Reconcile financial records with bank statements and cash balances.",
    "Verify invoices, receipts and payment documents before entry and filing.",
    "Organise and maintain financial records for easy retrieval.",
    "Provide documentation support during audits and tax inspections.",
    "Assist with other finance tasks assigned by the supervisor.",
  ],
  requirements: [
    "Diploma or Bachelor's degree in Accounting, Finance, Auditing or a related field.",
    "Good understanding of basic accounting principles and financial documentation.",
    "Proficiency in Microsoft Office; familiarity with accounting software is an advantage.",
    "Previous experience as a Finance Assistant or in document management is preferred.",
    "Strong attention to detail, organisational skills, integrity and confidentiality.",
  ],
  applicationSubject: "Finance Assistant - Ikeja",
});

console.log(`Job ready at /careers/${job.slug}`);
await mongoose.disconnect();
