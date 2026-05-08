import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

declare module "express" {
  interface Request {
    session?: { userId?: number } | null;
  }
}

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

const allowedOrigins = process.env.REPLIT_DOMAINS
  ? process.env.REPLIT_DOMAINS.split(",").map((d) => `https://${d.trim()}`)
  : [];

app.use(cors({
  origin: [...allowedOrigins, /localhost/],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(process.env.SESSION_SECRET ?? "trainova-secret-key"));

// Simple cookie-based session middleware
app.use((req, _res, next) => {
  const sessionCookie = (req as any).signedCookies?.session;
  if (sessionCookie) {
    try {
      req.session = JSON.parse(sessionCookie);
    } catch {
      req.session = null;
    }
  } else {
    req.session = null;
  }
  next();
});

// Session save middleware — run after route handlers set req.session
app.use((req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = (body: any) => {
    if (req.session !== undefined && req.session !== null) {
      res.cookie("session", JSON.stringify(req.session), {
        httpOnly: true,
        signed: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
    } else if (req.session === null) {
      res.clearCookie("session");
    }
    return originalJson(body);
  };
  next();
});

app.use("/api", router);

export default app;
