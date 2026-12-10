import * as jobService from "../services/jobService.js";

export async function list(_req, res) {
  res.json({ data: await jobService.listPublished() });
}

export async function getBySlug(req, res) {
  res.json({ data: await jobService.getPublishedBySlug(req.valid.params.slug) });
}
