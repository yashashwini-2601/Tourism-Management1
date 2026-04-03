const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 5001;
const DATA_PATH = path.join(__dirname, "data", "packages.json");
const USERS_PATH = path.join(__dirname, "data", "users.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function readPackages() {
  const raw = fs.readFileSync(DATA_PATH, "utf8");
  return JSON.parse(raw);
}

function readUsers() {
  if (!fs.existsSync(USERS_PATH)) {
    fs.writeFileSync(USERS_PATH, JSON.stringify([]));
  }
  const raw = fs.readFileSync(USERS_PATH, "utf8");
  return JSON.parse(raw || "[]");
}

function writeUsers(users) {
  fs.writeFileSync(USERS_PATH, JSON.stringify(users, null, 2));
}

function hashPassword(password) {
  const crypto = require("crypto");
  return crypto.createHash("sha256").update(password).digest("hex");
}

app.get("/api/packages", (req, res) => {
  const packages = readPackages();
  const { search = "", budget = "", duration = "" } = req.query;

  const filtered = packages.filter((item) => {
    const matchesSearch =
      item.destination.toLowerCase().includes(search.toLowerCase()) ||
      item.location.toLowerCase().includes(search.toLowerCase());

    const matchesBudget = budget
      ? item.price <= Number(budget)
      : true;

    const matchesDuration = duration
      ? item.days === Number(duration)
      : true;

    return matchesSearch && matchesBudget && matchesDuration;
  });

  res.json(filtered);
});

app.get("/api/packages/:id", (req, res) => {
  const packages = readPackages();
  const item = packages.find((pkg) => pkg.id === Number(req.params.id));

  if (!item) {
    return res.status(404).json({ message: "Package not found" });
  }

  res.json(item);
});

app.post("/api/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: "Name, email, and password are required." });
  }

  const users = readUsers();
  if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ success: false, message: "User already exists with this email." });
  }

  const newUser = {
    id: Date.now(),
    name,
    email,
    passwordHash: hashPassword(password)
  };

  users.push(newUser);
  writeUsers(users);

  return res.json({ success: true, message: "Registration successful. You can now log in." });
});

app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: "Email and password are required." });
  }

  const users = readUsers();
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ success: false, message: "Invalid email or password." });
  }

  return res.json({ success: true, message: "Login successful.", user: { id: user.id, name: user.name, email: user.email } });
});

app.post("/api/bookings", (req, res) => {
  const { name, email, phone, travelers, packageId } = req.body;

  if (!name || !email || !phone || !travelers || !packageId) {
    return res.status(400).json({
      success: false,
      message: "All booking fields are required."
    });
  }

  res.json({
    success: true,
    message: `Booking confirmed for ${name}. Our team will contact you soon.`
  });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const server = app.listen(PORT, () => {
  console.log(`Tourism Management app running at http://localhost:${PORT}`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Please stop the other process or set PORT to another value.`);
    process.exit(1);
  }
  throw err;
});
