import * as authService from "../services/authService.js";

export async function login(req, res) {
  res.json({ data: await authService.login(req.valid.body) });
}
