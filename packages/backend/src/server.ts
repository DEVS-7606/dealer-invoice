import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env, validateEnv } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.middleware.js";
import routes from "./routes/index.js";

validateEnv();

const app = express();

// Behind Vercel's proxy; without this every client shares one IP and rate limits hit everyone together
if (process.env.VERCEL === "1") app.set("trust proxy", 1);

app.use(helmet());

const allowedOrigins = [
  env.frontendUrl,
  "https://www.dealerinvoice.co.in",
  "https://dealerinvoice.co.in",
  "https://projects-nu-lemon.vercel.app",
  // This deployment's own Vercel URLs (set by Vercel), so a preview can call its own API
  ...[process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
    .filter(Boolean)
    .map((host) => `https://${host}`),
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
    // Browsers re-check cross-origin permission before each call unless told to cache it
    maxAge: 7200,
  }),
);
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "dealers-invoice-backend",
  });
});

app.use("/api", routes);

// Global error handler — must be registered after all routes
app.use(errorHandler);

// Only start the server when running locally (not on Vercel)
if (process.env.VERCEL !== "1") {
  app.listen(env.port, () => {
    console.log(`Backend server running on http://localhost:${env.port}`);
  });
}

export default app;
