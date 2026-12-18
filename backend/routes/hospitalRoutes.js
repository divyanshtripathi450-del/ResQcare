const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Hospital = require("../models/Hospital");
const authMiddleware = require("../middleware/authMiddleware");

// Haversine formula to calculate distance in KM
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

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
      location,
      emergencyAvailable,
      totalBeds,
      availableBeds,
      totalIcuBeds,
      availableIcuBeds,
      totalVentilators,
      availableVentilators,
      totalOxygenCylinders,
      availableOxygenCylinders,
      bloodBankAvailable,
      traumaCenterAvailable,
    } = req.body;

    const existingHospital = await Hospital.findOne({ email });
    if (existingHospital) {
      return res.status(400).json({
        message: "Hospital already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const hospital = await Hospital.create({
      hospitalName,
      email,
      password: hashedPassword,
      phone,
      address,
      city,
      location,
      emergencyAvailable,
      totalBeds,
      availableBeds,
      totalIcuBeds,
      availableIcuBeds,
      totalVentilators,
      availableVentilators,
      totalOxygenCylinders,
      availableOxygenCylinders,
      bloodBankAvailable,
      traumaCenterAvailable,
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
        location: hospital.location,
        emergencyAvailable: hospital.emergencyAvailable,
        totalBeds: hospital.totalBeds,
        availableBeds: hospital.availableBeds,
        totalIcuBeds: hospital.totalIcuBeds,
        availableIcuBeds: hospital.availableIcuBeds,
        totalVentilators: hospital.totalVentilators,
        availableVentilators: hospital.availableVentilators,
        totalOxygenCylinders: hospital.totalOxygenCylinders,
        availableOxygenCylinders: hospital.availableOxygenCylinders,
        bloodBankAvailable: hospital.bloodBankAvailable,
        traumaCenterAvailable: hospital.traumaCenterAvailable,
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

    const hospital = await Hospital.findOne({ email });
    if (!hospital) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      hospital.password
    );
    if (!isPasswordCorrect) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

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
        location: hospital.location,
        emergencyAvailable: hospital.emergencyAvailable,
        totalBeds: hospital.totalBeds,
        availableBeds: hospital.availableBeds,
        availableIcuBeds: hospital.availableIcuBeds,
        availableVentilators: hospital.availableVentilators,
        availableOxygenCylinders: hospital.availableOxygenCylinders,
        bloodBankAvailable: hospital.bloodBankAvailable,
        traumaCenterAvailable: hospital.traumaCenterAvailable,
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

// Update Hospital Live Resources & GPS Location (Protected: Hospital Only)
router.patch("/resources", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "hospital") {
      return res.status(403).json({
        success: false,
        message: "Only hospitals can update their resources",
      });
    }

    const allowedFields = [
      "location",
      "emergencyAvailable",
      "totalBeds",
      "availableBeds",
      "totalIcuBeds",
      "availableIcuBeds",
      "totalVentilators",
      "availableVentilators",
      "totalOxygenCylinders",
      "availableOxygenCylinders",
      "bloodBankAvailable",
      "traumaCenterAvailable",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided to update",
      });
    }

    const hospital = await Hospital.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: "Hospital not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Hospital resources updated successfully",
      hospital,
    });
  } catch (error) {
    console.log("Update Resources Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update resources",
      error: error.message,
    });
  }
});

// Find Nearest Hospitals Matching Emergency Resources
// Example: GET /api/hospitals/nearby?lat=28.4744&lng=77.5040&icu=true&ventilator=true&oxygen=true&radius=25
router.get("/nearby", async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const maxRadius = req.query.radius ? parseFloat(req.query.radius) : 50;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({
        success: false,
        message: "Valid lat and lng query parameters are required",
      });
    }

    // Build dynamic filter based on requested resources
    const filter = {
      emergencyAvailable: true,
      "location.latitude": { $ne: null },
      "location.longitude": { $ne: null },
    };

    if (req.query.beds === "true") filter.availableBeds = { $gt: 0 };
    if (req.query.icu === "true") filter.availableIcuBeds = { $gt: 0 };
    if (req.query.ventilator === "true") filter.availableVentilators = { $gt: 0 };
    if (req.query.oxygen === "true") filter.availableOxygenCylinders = { $gt: 0 };
    if (req.query.bloodBank === "true") filter.bloodBankAvailable = true;
    if (req.query.traumaCenter === "true") filter.traumaCenterAvailable = true;

    const hospitals = await Hospital.find(filter)
      .select("-password")
      .lean();

    const matchedHospitals = hospitals
      .filter(
        (h) =>
          h.location &&
          Number.isFinite(h.location.latitude) &&
          Number.isFinite(h.location.longitude)
      )
      .map((hospital) => {
        const distance = calculateDistance(
          lat,
          lng,
          hospital.location.latitude,
          hospital.location.longitude
        );
        return {
          ...hospital,
          distanceInKm: Number(distance.toFixed(2)),
        };
      })
      .filter((h) => h.distanceInKm <= maxRadius)
      .sort((a, b) => a.distanceInKm - b.distanceInKm);

    if (matchedHospitals.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No matching hospitals found within the selected radius",
      });
    }

    return res.status(200).json({
      success: true,
      count: matchedHospitals.length,
      hospitals: matchedHospitals,
    });
  } catch (error) {
    console.log("Nearby Hospitals Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to find nearby hospitals",
      error: error.message,
    });
  }
});

module.exports = router;