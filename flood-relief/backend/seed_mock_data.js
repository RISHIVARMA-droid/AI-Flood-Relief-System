const { Pool } = require("pg");
require("dotenv").config({ path: "./.env" });

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
});

const mockData = [
  { name: "Aarav Menon", location: "9.9312, 76.2673", message: "Extreme Rainfall: Medical / Evacuation needed immediately", level: "AUTO", phone: "9876543210", people_count: 3, priority_score: 95, status: "PENDING" },
  { name: "Lakshmi Nair", location: "9.9816, 76.2999", message: "Heavy Rainfall: Requesting Food Supply", level: "AUTO", phone: "9876543211", people_count: 5, priority_score: 65, status: "PENDING" },
  { name: "Rohan Varma", location: "9.4981, 76.3388", message: "Extreme Rainfall: Evacuation / Trapped inside building", level: "AUTO", phone: "9876543212", people_count: 2, priority_score: 85, status: "PENDING" }, // In-progress is treated as pending on dashboard
  { name: "Surya Prakash", location: "9.5916, 76.5222", message: "Moderate Rainfall: Need Shelter", level: "AUTO", phone: "9876543213", people_count: 1, priority_score: 35, status: "PENDING" },
  { name: "Kavya Krishna", location: "10.5276, 76.2144", message: "Heavy Rainfall: Medical (Pregnancy) emergency", level: "AUTO", phone: "9876543214", people_count: 2, priority_score: 75, status: "PENDING" },
  { name: "Ashwin Kumar", location: "9.6841, 76.3350", message: "Light Rainfall: Information / Roads blocked", level: "AUTO", phone: "9876543215", people_count: 1, priority_score: 15, status: "RESOLVED" },
  { name: "Meenakshi S", location: "9.7491, 76.3986", message: "Extreme Rainfall: Evacuation (Elderly) required", level: "AUTO", phone: "9876543216", people_count: 4, priority_score: 90, status: "PENDING" },
  { name: "Rahul Pillai", location: "10.3119, 76.3340", message: "Moderate Rainfall: Food Supply", level: "AUTO", phone: "9876543217", people_count: 6, priority_score: 40, status: "RESOLVED" },
  { name: "Divya G", location: "10.1960, 76.3860", message: "Heavy Rainfall: Shelter / Blankets", level: "AUTO", phone: "9876543218", people_count: 3, priority_score: 55, status: "PENDING" },
  { name: "Thomas Chacko", location: "10.1444, 76.2255", message: "Extreme Rainfall: Trapped / Evacuation", level: "AUTO", phone: "9876543219", people_count: 8, priority_score: 88, status: "PENDING" },
  { name: "Nithya B", location: "10.7719, 75.9257", message: "Moderate Rainfall: Medicine Drop", level: "AUTO", phone: "9876543220", people_count: 1, priority_score: 45, status: "RESOLVED" },
  { name: "Vishnu T", location: "10.7867, 76.6548", message: "Light Rainfall: Requesting Sandbags", level: "AUTO", phone: "9876543221", people_count: 2, priority_score: 10, status: "RESOLVED" },
  { name: "Anjali Das", location: "10.1130, 76.4746", message: "Heavy Rainfall: Food Supply", level: "AUTO", phone: "9876543222", people_count: 4, priority_score: 60, status: "PENDING" },
  { name: "Suresh Babu", location: "9.9829, 76.5822", message: "Moderate Rainfall: Clean Drinking Water", level: "AUTO", phone: "9876543223", people_count: 5, priority_score: 30, status: "PENDING" },
  { name: "Fatima P", location: "9.4217, 76.4426", message: "Extreme Rainfall: Evacuation (Children)", level: "AUTO", phone: "9876543224", people_count: 6, priority_score: 98, status: "PENDING" }
];

async function seedData() {
  console.log("🌱 Injecting mock flood request data into database...");
  try {
    let insertedCount = 0;
    for (const data of mockData) {
      await pool.query(
        "INSERT INTO sos_requests (name, message, location, level, phone, people_count, priority_score, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
        [data.name, data.message, data.location, data.level, data.phone, data.people_count, data.priority_score, data.status]
      );
      insertedCount++;
    }
    console.log(`✅ successfully injected ${insertedCount} test records!`);
  } catch (err) {
    console.error("❌ Seeding error:", err);
  } finally {
    await pool.end();
  }
}

seedData();
