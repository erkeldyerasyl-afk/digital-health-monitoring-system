import jwt from "jsonwebtoken";
import { users } from "../data/store.js";

const secret = process.env.JWT_SECRET || "isc-health-secret";

export const createToken = (user) =>
  jwt.sign({ userId: user.id, role: user.role }, secret, { expiresIn: "8h" });

export const authGuard = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.replace("Bearer ", "")
    : null;

  if (!token) {
    return res.status(401).json({ message: "Authentication token missing" });
  }

  try {
    const payload = jwt.verify(token, secret);
    const user = users.find((u) => u.id === payload.userId);
    if (!user) {
      return res.status(401).json({ message: "Invalid token user" });
    }
    req.user = user;
    next();
  } catch (_error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
