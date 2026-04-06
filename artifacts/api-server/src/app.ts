import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes/index.js";
import { logger } from "./lib/logger.js";
import { initGenesisBlock } from "./lib/blockchain.js";
import { seedDemoData } from "./lib/seed.js";

const app: Express = express();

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
app.use(cors());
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
