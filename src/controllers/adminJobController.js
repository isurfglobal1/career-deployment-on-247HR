import * as jobService from "../services/jobService.js";

export async function list(req, res) {
  res.json({ data: await jobService.listAll(req.valid.query) });
}

export async function get(req, res) {
  res.json({ data: await jobService.getById(req.valid.params.id) });
}

export async function create(req, res) {
  res.status(201).json({ data: await jobService.create(req.valid.body) });
}

export async function update(req, res) {
  res.json({ data: await jobService.update(req.valid.params.id, req.valid.body) });
}

export async function setStatus(req, res) {
  res.json({ data: await jobService.setStatus(req.valid.params.id, req.valid.body.status) });
}

export async function setPinned(req, res) {
  res.json({ data: await jobService.setPinned(req.valid.params.id, req.valid.body.pinned) });
}

export async function remove(req, res) {
  await jobService.remove(req.valid.params.id);
  res.status(204).end();
}
