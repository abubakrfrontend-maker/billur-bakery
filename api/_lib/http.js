// Small helpers shared by the API endpoints.
export const fail = (res, status, error) => res.status(status).json({ error });

export function requirePost(req, res) {
  if (req.method === "POST") return true;
  res.setHeader("Allow", "POST");
  fail(res, 405, "method");
  return false;
}
/** Runs a handler and turns an unexpected error into a logged 500 instead of a crash page. */
export const safe = (name, handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (e) {
    console.error(`[${name}]`, e);
    if (!res.headersSent) fail(res, 500, "server");
  }
};
export const str = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
