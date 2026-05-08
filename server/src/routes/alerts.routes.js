import express from "express";
import { patients } from "../data/store.js";
import { buildAlertReasons, evaluatePatientStatus } from "../utils/alertRules.js";

const router = express.Router();

router.get("/", (req, res) => {
  const scopedPatients =
    req.user.role === "patient"
      ? patients.filter((patient) => patient.userId === req.user.id)
      : patients;

  const alerts = scopedPatients
    .map((patient) => {
      const status = evaluatePatientStatus(patient);
      if (status !== "critical") return null;
      return {
        patientId: patient.id,
        fullName: patient.fullName,
        reasons: buildAlertReasons(patient),
        updatedAt: patient.updatedAt
      };
    })
    .filter(Boolean);

  return res.json(alerts);
});

export default router;
