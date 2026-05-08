import bcrypt from "bcryptjs";
import fs from "fs";
import { nanoid } from "nanoid";
import path from "path";
import { fileURLToPath } from "url";

const nowIso = () => new Date().toISOString();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, "db.json");

const adminPasswordHash = bcrypt.hashSync("Admin@123", 10);
const clinicianPasswordHash = bcrypt.hashSync("Clinician@123", 10);
const patientPasswordHash = bcrypt.hashSync("Patient@123", 10);

const defaultUsers = [
  {
    id: "u-admin-1",
    fullName: "System Admin",
    email: "admin@clinic.com",
    passwordHash: adminPasswordHash,
    demoPassword: "Admin@123",
    role: "admin",
    phoneNumber: "+77000000001",
    address: "Regional HQ",
    createdAt: nowIso(),
    updatedAt: nowIso()
  },
  {
    id: "u-clinician-1",
    fullName: "Clinic Clinician",
    email: "clinician@clinic.com",
    passwordHash: clinicianPasswordHash,
    demoPassword: "Clinician@123",
    role: "clinician",
    phoneNumber: "+77000000002",
    address: "Rural Clinic A",
    createdAt: nowIso(),
    updatedAt: nowIso()
  },
  {
    id: "u-patient-1",
    fullName: "Aruzhan Bek",
    email: "patient@clinic.com",
    passwordHash: patientPasswordHash,
    demoPassword: "Patient@123",
    role: "patient",
    phoneNumber: "+77000000003",
    address: "Village North",
    createdAt: nowIso(),
    updatedAt: nowIso()
  }
];

const defaultPatients = [
  {
    id: "p-1",
    userId: "u-patient-1",
    fullName: "Aruzhan Bek",
    age: 41,
    gender: "female",
    phoneNumber: "+77000000003",
    address: "Village North",
    emergencyContact: "+77000000999",
    vitals: {
      temperature: 37.2,
      bloodPressure: 126,
      pulseRate: 77,
      oxygenLevel: 97
    },
    medical: {
      chronicDiseases: ["Diabetes"],
      allergies: "Penicillin",
      notes: "Monthly check required"
    },
    status: "stable",
    createdBy: "u-clinician-1",
    createdAt: nowIso(),
    updatedAt: nowIso(),
    healthHistory: []
  }
];

export const predefinedChronicDiseases = [
  "Diabetes",
  "Asthma",
  "Hypertension",
  "COPD",
  "Heart Disease",
  "Kidney Disease",
  "Cancer",
  "Stroke History"
];

const seedData = () => ({
  users: defaultUsers,
  patients: defaultPatients
});

const ensureStoreFile = () => {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(seedData(), null, 2), "utf-8");
  }
};

const readStoreFile = () => {
  ensureStoreFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
    const users = Array.isArray(parsed.users) ? parsed.users : defaultUsers;
    const patients = Array.isArray(parsed.patients) ? parsed.patients : defaultPatients;
    return { users, patients };
  } catch (_e) {
    const initial = seedData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }
};

const loaded = readStoreFile();
export const users = loaded.users;
export const patients = loaded.patients;

export const saveStore = () => {
  const payload = { users, patients };
  fs.writeFileSync(DATA_FILE, JSON.stringify(payload, null, 2), "utf-8");
};

export const createId = (prefix = "") => `${prefix}${nanoid(10)}`;
