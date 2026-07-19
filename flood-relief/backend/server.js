const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { body, validationResult } = require("express-validator");
require("dotenv").config();

const PORT = process.env.PORT || 3000;


const app = express();

// Security Headers
app.use(helmet());
app.use(cors());

// Payload size limit
app.use(express.json({ limit: "10mb" }));

// Rate Limiter
const apiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 20, // limit each IP to 20 requests per window
  message: { error: "Too many requests. Please try again later." }
});

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
});


function calculatePriority(message, people_count) {
  let score = 0;
  const text = (message || "").toLowerCase();

  // 🔴 High risk keywords
  if (text.includes("trapped")) score += 40;
  if (text.includes("stuck") || text.includes("stranded")) score += 30;
  if (text.includes("help") || text.includes("emergency") || text.includes("plea")) score += 20;

  // 👶 Vulnerable people
  if (text.includes("child") || text.includes("children") || text.includes("baby") || text.includes("infant")) score += 20;
  if (text.includes("elderly") || text.includes("old") || text.includes("senior")) score += 20;
  if (text.includes("pregnant") || text.includes("medical")) score += 20;

  // 🌊 Flood severity
  if (text.includes("water rising") || text.includes("drowning")) score += 30;
  if (text.includes("flood") || text.includes("current") || text.includes("neck deep")) score += 15;

  // 👥 Scale Impact
  const count = parseInt(people_count) || 1;
  if (count >= 5) score += 20;
  else if (count > 1) score += 10;

  // Base score maximum limit is 100
  return Math.min(score, 100);
}


app.post("/sos", apiLimiter, [
  body('name').trim().isLength({ min: 1, max: 100 }).escape().withMessage("Valid name required"),
  body('message').trim().isLength({ min: 1, max: 1000 }).escape().withMessage("Valid message required"),
  body('location').trim().isLength({ min: 1, max: 300 }).escape().withMessage("Valid location required"),
  body('phone').trim().isLength({ min: 5, max: 20 }).escape().withMessage("Valid phone required"),
  body('people_count').optional().isInt({ min: 1, max: 100 }).withMessage("Invalid people count"),
  body('audio_base64').optional().isString().withMessage("Invalid audio format")
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log("❌ Validation failed:", errors.array());
    return res.status(400).json({ error: errors.array()[0].msg });
  }

  try {
    const { name, message, location, phone, people_count, audio_base64 } = req.body;
    const finalCount = people_count ? parseInt(people_count, 10) : 1;
    const priority_score = calculatePriority(message, finalCount);
    
    // Default level text to preserve NOT NULL constraints
    const level = "AUTO";

    console.log("📩 Incoming clean SOS:", { name, score: priority_score, phone, people_count: finalCount, has_audio: !!audio_base64 });

    await pool.query(
      "INSERT INTO sos_requests (name, message, location, level, phone, people_count, priority_score, audio_base64) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
      [name, message, location, level, phone, finalCount, priority_score, audio_base64 || null]
    );

    console.log("✅ SOS inserted with priority_score:", priority_score);
    res.status(201).json({ message: "SOS saved successfully", priority_score });

  } catch (err) {
    console.error("🔥 DB ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});


app.get("/sos", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *, 
        (
          COALESCE(priority_score, 0)
          +
          -- Time decay factor: urgency grows by 5 points every hour, capped at 30 additional time points
          LEAST((EXTRACT(EPOCH FROM (NOW() - created_at)) / 3600) * 5, 30)
        ) AS dynamic_score
      FROM public.sos_requests
      ORDER BY dynamic_score DESC, people_count DESC, created_at ASC
      LIMIT 150
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});






app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});







// UPDATE SOS STATUS
app.put("/sos/:id", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  try {
    await pool.query(
      "UPDATE sos_requests SET status = $1 WHERE id = $2",
      [status, id]
    );

    res.json({ message: "Status updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update status" });
  }
});


// PROACTIVE RISK PREDICTION API (SIMULATED IMD RAINFALL + USGS ELEVATION)
app.get("/api/predict-risk", apiLimiter, (req, res) => {
  const baseLat = 20.5937, baseLng = 78.9629;
  const points = [];
  
  // Generating artificial high-risk heatmap zones (300 points) representing
  // historical flood plains intersecting dynamic severe weather tracks
  for(let i = 0; i < 300; i++) {
    const latOffset = (Math.random() - 0.5) * 8; 
    const lngOffset = (Math.random() - 0.5) * 8;
    const intensity = Math.random() * 0.6 + 0.4; // 0.4 to 1.0 (Critical)
    points.push({ lat: baseLat + latOffset, lng: baseLng + lngOffset, intensity });
  }
  
  res.json({ success: true, points });
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
