import express from "express";
import cors from "cors";
import morgan from "morgan";
import authRoutes from "./routes/auth.routes.js";
import patientRoutes from "./routes/patients.routes.js";
import alertsRoutes from "./routes/alerts.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import { authGuard } from "./middleware/auth.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/patients", authGuard, patientRoutes);
app.use("/api/alerts", authGuard, alertsRoutes);
app.use("/api/profile", authGuard, profileRoutes);

app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Something went wrong" });
});

export default app;
