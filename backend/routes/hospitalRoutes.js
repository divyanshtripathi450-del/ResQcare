const mongoose = require("mongoose");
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

// Compare Multiple Hospitals Side-by-Side
// Endpoint: POST /api/hospitals/compare
router.post("/compare", async (req, res) => {
  try {
    const { hospitalIds, latitude, longitude } = req.body;

    // 1. Validate hospitalIds array (min 2, max 5)
    if (!Array.isArray(hospitalIds) || hospitalIds.length < 2 || hospitalIds.length > 5) {
      return res.status(400).json({
        success: false,
        message: "Please provide between 2 and 5 hospital IDs to compare",
      });
    }

    // Remove duplicate IDs & validate ObjectId format
    const uniqueIds = [...new Set(hospitalIds)];
    const invalidIds = uniqueIds.filter((id) => !mongoose.Types.ObjectId.isValid(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid hospital ID(s) provided",
        invalidIds,
      });
    }

    // 2. Fetch hospitals safely without passwords
    const hospitals = await Hospital.find({
      _id: { $in: uniqueIds },
    })
      .select("-password")
      .lean();

    if (hospitals.length < 2) {
      return res.status(404).json({
        success: false,
        message: "At least 2 valid hospitals are required for comparison",
      });
    }

    // Check if user sent valid coordinates for distance calculation
    const hasCoordinates =
      latitude !== undefined &&
      longitude !== undefined &&
      Number.isFinite(Number(latitude)) &&
      Number.isFinite(Number(longitude));

    const userLat = hasCoordinates ? Number(latitude) : null;
    const userLng = hasCoordinates ? Number(longitude) : null;

    // 3. Build clean side-by-side comparison payload
    const comparison = hospitals.map((h) => {
      let distanceInKm = null;
      if (
        hasCoordinates &&
        h.location &&
        Number.isFinite(h.location.latitude) &&
        Number.isFinite(h.location.longitude)
      ) {
        distanceInKm = Number(
          calculateDistance(
            userLat,
            userLng,
            h.location.latitude,
            h.location.longitude
          ).toFixed(2)
        );
      }

      return {
        id: h._id,
        hospitalName: h.hospitalName,
        city: h.city,
        address: h.address,
        phone: h.phone,
        emergencyAvailable: h.emergencyAvailable,
        distanceInKm,
        beds: {
          available: h.availableBeds,
          total: h.totalBeds,
        },
        icuBeds: {
          available: h.availableIcuBeds,
          total: h.totalIcuBeds,
        },
        ventilators: {
          available: h.availableVentilators,
          total: h.totalVentilators,
        },
        oxygenCylinders: {
          available: h.availableOxygenCylinders,
          total: h.totalOxygenCylinders,
        },
        bloodBankAvailable: h.bloodBankAvailable,
        traumaCenterAvailable: h.traumaCenterAvailable,
      };
    });

    // Sort by distance if coordinates were provided
    if (hasCoordinates) {
      comparison.sort((a, b) => {
        if (a.distanceInKm === null) return 1;
        if (b.distanceInKm === null) return -1;
        return a.distanceInKm - b.distanceInKm;
      });
    }

    // 4. Quick summary highlights (useful for frontend UI badges)
    const summary = {
      nearestHospital:
        hasCoordinates && comparison[0]?.distanceInKm !== null
          ? comparison[0].hospitalName
          : null,
      mostAvailableBeds: [...comparison].sort(
        (a, b) => b.beds.available - a.beds.available
      )[0].hospitalName,
      mostIcuBeds: [...comparison].sort(
        (a, b) => b.icuBeds.available - a.icuBeds.available
      )[0].hospitalName,
      mostVentilators: [...comparison].sort(
        (a, b) => b.ventilators.available - a.ventilators.available
      )[0].hospitalName,
    };

    return res.status(200).json({
      success: true,
      count: comparison.length,
      summary,
      hospitals: comparison,
    });
  } catch (error) {
    console.log("Compare Hospitals Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to compare hospitals",
      error: error.message,
    });
  }
});
// Normal Mode: Browse & Filter All Hospitals
// Example: GET /api/hospitals?city=Greater Noida&search=care&beds=true&page=1&limit=10
router.get("/", async (req, res) => {
  try {
    const {
      city,
      search,
      beds,
      icu,
      ventilator,
      oxygen,
      bloodBank,
      traumaCenter,
      emergencyAvailable,
    } = req.query;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = {};

    if (city) {
      filter.city = { $regex: city.trim(), $options: "i" };
    }

    if (search) {
      const regex = { $regex: search.trim(), $options: "i" };
      filter.$or = [{ hospitalName: regex }, { address: regex }];
    }

    if (beds === "true") filter.availableBeds = { $gt: 0 };
    if (icu === "true") filter.availableIcuBeds = { $gt: 0 };
    if (ventilator === "true") filter.availableVentilators = { $gt: 0 };
    if (oxygen === "true") filter.availableOxygenCylinders = { $gt: 0 };
    if (bloodBank === "true") filter.bloodBankAvailable = true;
    if (traumaCenter === "true") filter.traumaCenterAvailable = true;
    if (emergencyAvailable === "true") filter.emergencyAvailable = true;

    const [hospitals, total] = await Promise.all([
      Hospital.find(filter)
        .select("-password")
        .sort({ availableBeds: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Hospital.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: hospitals.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hospitals,
    });
  } catch (error) {
    console.log("List Hospitals Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch hospitals",
      error: error.message,
    });
  }
});

// Normal Mode: Get Single Hospital Public Details
// Example: GET /api/hospitals/6b25a0f1dd4c8113ecfbdd20
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid hospital ID",
      });
    }

    const hospital = await Hospital.findById(id).select("-password").lean();

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: "Hospital not found",
      });
    }

    return res.status(200).json({
      success: true,
      hospital,
    });
  } catch (error) {
    console.log("Get Hospital Details Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch hospital details",
      error: error.message,
    });
  }
});
module.exports = router;