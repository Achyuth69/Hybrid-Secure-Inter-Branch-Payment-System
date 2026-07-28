import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes/index.js";
import { logger } from "./lib/logger.js";
import { initGenesisBlock } from "./lib/blockchain.js";
import { seedDemoData } from "./lib/seed.js";

const app: Express = express();

// In production nginx serves the frontend on the same origin, so CORS is only
// needed for local dev (wildcard) or when hosting frontend separately (e.g. Vercel).
// Set CORS_ORIGIN to a comma-separated list of allowed origins, e.g.:
//   CORS_ORIGIN=https://your-app.vercel.app,https://www.yourdomain.com
const corsOrigin: boolean | string | string[] =
  process.env["NODE_ENV"] === "production"
    ? (() => {
        const raw = process.env["CORS_ORIGIN"];
        if (!raw) return false; // same-origin only (full-stack Docker)
        const origins = raw.split(",").map((o) => o.trim()).filter(Boolean);
        return origins.length === 1 ? origins[0] : origins;
      })()
    : true; // dev: allow all origins

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

async function initialize() {
  try {
    await initGenesisBlock();
    await seedDemoData();
    logger.info("Application initialized");
  } catch (err) {
    logger.error({ err }, "Initialization error");
  }
}

initialize();

export default app;
