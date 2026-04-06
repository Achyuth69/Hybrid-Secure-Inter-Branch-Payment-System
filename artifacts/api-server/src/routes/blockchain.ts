import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { getBlocks, validateChain } from "../lib/blockchain.js";

const router = Router();

router.get("/blockchain", requireAuth, async (req, res) => {
  const limit = Math.min(parseInt(String(req.query["limit"] ?? "50")), 200);
  const blocks = await getBlocks(limit);
  const { isValid } = await validateChain();

  res.json({ blocks, length: blocks.length, isValid });
});

router.get("/blockchain/validate", requireAuth, async (req, res) => {
  const result = await validateChain();
  res.json({
    ...result,
    message: result.isValid
      ? `Blockchain is valid. All ${result.blocksChecked} blocks verified.`
      : `Blockchain integrity compromised! ${result.invalidBlocks.length} invalid block(s) detected at indices: ${result.invalidBlocks.join(", ")}`,
  });
});

export default router;
