const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const pool = require("./db");
const houseRoutes = require("./routes/houses");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api/houses", houseRoutes);

// Test route
app.get("/", (req, res) => {
  res.json({
    message: "NestMate backend is running 🚀",
  });
});

// Database connection test
pool.query("SELECT NOW()", (err, result) => {
  if (err) {
    console.error("❌ Database connection failed:");
    console.error(err.message);
  } else {
    console.log("✅ Database connected!");
    console.log("Current time:", result.rows[0].now);
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});