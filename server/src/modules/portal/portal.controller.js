import { asyncHandler } from "../../utils/async-handler.js";
import { decisionSchema } from "./portal.schemas.js";
import { decideChange, getPortalView } from "./portal.service.js";

export const show = asyncHandler(async (req, res) => {
  const portal = await getPortalView(req.params.token);
  res.json({ data: { portal } });
});

export const decide = asyncHandler(async (req, res) => {
  const input = decisionSchema.parse(req.body ?? {});
  const result = await decideChange(req.params.token, req.params.changeId, input);
  res.json({ data: result });
});
