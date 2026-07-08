const express = require("express");
const router = express.Router();
const pool = require("../db");

// GET all houses
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM houses ORDER BY id ASC"
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Failed to fetch houses",
    });
  }
});

// POST a new house
router.post("/", async (req, res) => {
  try {
    const {
      title,
      address,
      price,
      beds,
      baths,
      sqft,
      property_type,
      available_date,
      image,
      description,
      landlord_name,
      landlord_rating,
      rating,
      review_count,
      interested_count,
    } = req.body;

    const result = await pool.query(
      `
      INSERT INTO houses (
        title,
        address,
        price,
        beds,
        baths,
        sqft,
        property_type,
        available_date,
        image,
        description,
        landlord_name,
        landlord_rating,
        rating,
        review_count,
        interested_count
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15
      )
      RETURNING *
      `,
      [
        title,
        address,
        price,
        beds,
        baths,
        sqft,
        property_type,
        available_date,
        image,
        description,
        landlord_name,
        landlord_rating,
        rating,
        review_count,
        interested_count,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Failed to create house",
    });
  }
});

module.exports = router;