import express from "express";
import { createId, patients, saveStore, users } from "../data/store.js";
import { allowRoles } from "../middleware/roles.js";
import { evaluatePatientStatus } from "../utils/alertRules.js";
import { normalizePatientInput, validateVitals } from "../utils/validators.js";

const router = express.Router();

const canAccessPatient = (user, patient) =>
  user.role === "admin" || user.role === "clinician" || patient.userId === user.id;

router.get("/", (req, res) => {
  const list =
    req.user.role === "patient"
      ? patients.filter((p) => p.userId === req.user.id)
      : [...patients];

  list.sort((a, b) => (a.status === "critical" ? -1 : 1));
  res.json(list);
});

router.get("/search", allowRoles("admin", "clinician"), (req, res) => {
  const query = String(req.query.q || "").trim().toLowerCase();
  if (!query) return res.json([]);

  const matches = patients.filter((patient) =>
    patient.fullName.toLowerCase().includes(query)
  );
  return res.json(matches);
});

router.get("/:id", (req, res) => {
  const patient = patients.find((p) => p.id === req.params.id);
  if (!patient) return res.status(404).json({ message: "Patient not found" });
  if (!canAccessPatient(req.user, patient)) {
    return res.status(403).json({ message: "Access denied" });
  }
  if (["admin", "clinician"].includes(req.user.role)) {
    const linkedUser = users.find((u) => u.id === patient.userId);
    return res.json({
      ...patient,
      demoCredentials: linkedUser
        ? {
          email: linkedUser.email,
          temporaryPassword: linkedUser.demoPassword || null
        }
        : null
    });
  }
  return res.json(patient);
});

router.post("/", allowRoles("admin", "clinician"), (req, res) => {
  const normalized = normalizePatientInput(req.body);
  if (!normalized.fullName) {
    return res.status(400).json({ message: "Patient full name is required" });
  }
  const vitalsError = validateVitals(normalized.vitals);
  if (vitalsError) return res.status(400).json({ message: vitalsError });

  const patient = {
    id: createId("p-"),
    userId: req.body.userId || null,
    ...normalized,
    status: "stable",
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  patient.status = evaluatePatientStatus(patient);
  patient.healthHistory = [
    {
      vitals: patient.vitals,
      medical: patient.medical,
      status: patient.status,
      updatedBy: req.user.id,
      updatedAt: patient.updatedAt
    }
  ];
  patients.push(patient);
  saveStore();
  return res.status(201).json(patient);
});

router.put("/:id", (req, res) => {
  const idx = patients.findIndex((p) => p.id === req.params.id);
  if (idx < 0) return res.status(404).json({ message: "Patient not found" });

  const existing = patients[idx];
  if (!canAccessPatient(req.user, existing)) {
    return res.status(403).json({ message: "Access denied" });
  }

  const mergedInput =
    req.user.role === "patient"
      ? {
        ...existing,
        vitals: req.body.vitals || existing.vitals,
        medical: {
          ...(existing.medical || {}),
          ...(req.body.medical || {})
        }
      }
      : { ...existing, ...req.body };

  const normalized = normalizePatientInput(mergedInput);
  const vitalsError = validateVitals(normalized.vitals);
  if (vitalsError) return res.status(400).json({ message: vitalsError });
  const updated = {
    ...existing,
    ...normalized,
    updatedAt: new Date().toISOString()
  };
  updated.status = evaluatePatientStatus(updated);
  updated.healthHistory = [
    ...(Array.isArray(existing.healthHistory) ? existing.healthHistory : []),
    {
      vitals: updated.vitals,
      medical: updated.medical,
      status: updated.status,
      updatedBy: req.user.id,
      updatedAt: updated.updatedAt
    }
  ].slice(-20);
  patients[idx] = updated;
  saveStore();
  return res.json(updated);
});

router.delete("/:id", allowRoles("admin", "clinician"), (req, res) => {
  const idx = patients.findIndex((p) => p.id === req.params.id);
  if (idx < 0) return res.status(404).json({ message: "Patient not found" });
  const [removed] = patients.splice(idx, 1);

  if (removed.userId) {
    const uIdx = users.findIndex((u) => u.id === removed.userId && u.role === "patient");
    if (uIdx >= 0) users.splice(uIdx, 1);
  }
  saveStore();

  return res.json({ message: "Patient deleted successfully" });
});

export default router;
