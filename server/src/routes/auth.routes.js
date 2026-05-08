import express from "express";
import bcrypt from "bcryptjs";
import { createId, patients, saveStore, users } from "../data/store.js";
import { createToken } from "../middleware/auth.js";
import { evaluatePatientStatus } from "../utils/alertRules.js";
import { isValidEmail, normalizePatientInput, requireFields } from "../utils/validators.js";

const router = express.Router();
const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;

router.get("/recent-accounts", (_req, res) => {
  const recent = [...users]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8)
    .map((user) => ({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    }));
  return res.json(recent);
});

router.post("/register", async (req, res) => {
  const { valid, missing } = requireFields(req.body, ["fullName", "email", "password"]);
  if (!valid) {
    return res.status(400).json({ message: `Missing fields: ${missing.join(", ")}` });
  }

  const email = String(req.body.email).toLowerCase().trim();
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: "Invalid email format" });
  }
  if (users.some((u) => u.email === email)) {
    return res.status(409).json({ message: "Email already registered" });
  }

  const role = ["admin", "clinician", "patient"].includes(req.body.role) ? req.body.role : "patient";
  const passwordHash = await bcrypt.hash(String(req.body.password), 10);
  const user = {
    id: createId("u-"),
    fullName: String(req.body.fullName).trim(),
    email,
    passwordHash,
    demoPassword: String(req.body.password),
    role,
    phoneNumber: String(req.body.phoneNumber || "").trim(),
    address: String(req.body.address || "").trim(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  users.push(user);

  if (role === "patient") {
    const normalized = normalizePatientInput({
      ...req.body,
      fullName: user.fullName,
      phoneNumber: user.phoneNumber,
      address: user.address
    });

    const patient = {
      id: createId("p-"),
      userId: user.id,
      ...normalized,
      status: "stable",
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    patient.status = evaluatePatientStatus(patient);
    patients.push(patient);
  }
  saveStore();

  const token = createToken(user);
  return res.status(201).json({
    token,
    user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role }
  });
});

router.post("/reset-password", async (req, res) => {
  const email = String(req.body.email || "").toLowerCase().trim();
  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ message: "Invalid email format" });
  }
  const user = users.find((u) => u.email === email);
  if (!user) {
    return res.status(404).json({ message: "Email not found" });
  }

  const providedPassword = String(req.body.newPassword || "").trim();
  if (!providedPassword) {
    return res.status(400).json({ message: "Invalid password" });
  }
  const nextPassword = providedPassword;
  if (!passwordRegex.test(nextPassword)) {
    return res.status(400).json({ message: "Invalid password" });
  }

  user.passwordHash = await bcrypt.hash(nextPassword, 10);
  user.demoPassword = nextPassword;
  user.updatedAt = new Date().toISOString();
  saveStore();

  return res.json({
    message: "Password updated successfully",
    temporaryPassword: nextPassword
  });
});

router.post("/login", async (req, res) => {
  const { valid, missing } = requireFields(req.body, ["email", "password"]);
  if (!valid) {
    return res.status(400).json({ message: `Missing fields: ${missing.join(", ")}` });
  }

  const email = String(req.body.email).toLowerCase().trim();
  const user = users.find((u) => u.email === email);
  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const match = await bcrypt.compare(String(req.body.password), user.passwordHash);
  if (!match) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const token = createToken(user);
  return res.json({
    token,
    user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role }
  });
});

export default router;
