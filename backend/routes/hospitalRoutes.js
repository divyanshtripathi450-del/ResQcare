const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Hospital = require("../models/Hospital");

// Hospital Registration
router.post("/register", async (req, res) => {
  try {
    const {
      hospitalName,
      email,
      password,
      phone,
      address,
      city,
      emergencyAvailable,
      totalBeds,
      availableBeds,
    } = req.body;

    // Check if hospital already exists
    const existingHospital = await Hospital.findOne({ email });

    if (existingHospital) {
      return res.status(400).json({
        message: "Hospital already registered",
      });
    }
    // Hash password
const hashedPassword = await bcrypt.hash(password, 10);

    // Create hospital
    const hospital = await Hospital.create({
      hospitalName,
      email,
      password:hashedPassword,
      phone,
      address,
      city,
      emergencyAvailable,
      totalBeds,
      availableBeds,
    });

    res.status(201).json({
      message: "Hospital registered successfully",
      hospital: {
        id: hospital._id,
        hospitalName: hospital.hospitalName,
        email: hospital.email,
        phone: hospital.phone,
        address: hospital.address,
        city: hospital.city,
        emergencyAvailable: hospital.emergencyAvailable,
        totalBeds: hospital.totalBeds,
        availableBeds: hospital.availableBeds,
      },
    });
  } catch (error) {
    console.log("Hospital Registration Error:", error.message);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
});

// Hospital Login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if hospital exists
    const hospital = await Hospital.findOne({ email });

    if (!hospital) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    // Check password
    const isPasswordCorrect = await bcrypt.compare(
      password,
      hospital.password
    );

    if (!isPasswordCorrect) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    // Create JWT token
    const token = jwt.sign(
      {
        id: hospital._id,
        role: "hospital",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    res.json({
      message: "Hospital login successful",
      token,
      hospital: {
        id: hospital._id,
        hospitalName: hospital.hospitalName,
        email: hospital.email,
        phone: hospital.phone,
        city: hospital.city,
        emergencyAvailable: hospital.emergencyAvailable,
        totalBeds: hospital.totalBeds,
        availableBeds: hospital.availableBeds,
      },
    });
  } catch (error) {
    console.log("Hospital Login Error:", error.message);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
});

module.exports = router;
