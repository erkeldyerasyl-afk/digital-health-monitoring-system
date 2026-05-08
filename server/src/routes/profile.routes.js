import express from "express";
import { saveStore, users } from "../data/store.js";

const router = express.Router();

router.get("/", (req, res) => {
  const user = users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ message: "Profile not found" });

  const safeUser = {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    phoneNumber: user.phoneNumber,
    address: user.address,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
  return res.json(safeUser);
});

router.put("/", (req, res) => {
  const idx = users.findIndex((u) => u.id === req.user.id);
  if (idx < 0) return res.status(404).json({ message: "Profile not found" });

  users[idx] = {
    ...users[idx],
    fullName: String(req.body.fullName || users[idx].fullName).trim(),
    phoneNumber: String(req.body.phoneNumber || users[idx].phoneNumber).trim(),
    address: String(req.body.address || users[idx].address).trim(),
    updatedAt: new Date().toISOString()
  };
  saveStore();

  const safeUser = {
    id: users[idx].id,
    fullName: users[idx].fullName,
    email: users[idx].email,
    role: users[idx].role,
    phoneNumber: users[idx].phoneNumber,
    address: users[idx].address,
    updatedAt: users[idx].updatedAt
  };
  return res.json(safeUser);
});

export default router;
