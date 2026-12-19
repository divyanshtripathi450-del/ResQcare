const express = require("express");
const router = express.Router();

const EmergencyRequest = require("../models/EmergencyRequest");
const mongoose = require("mongoose");
const Ambulance = require("../models/Ambulance");
const authMiddleware = require("../middleware/authMiddleware");
const Hospital = require("../models/Hospital");

// Calculate distance between two GPS coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in KM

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

router.post("/", authMiddleware, async (req, res) => {
  try {
    const { emergencyType, description, location, latitude, longitude } =
      req.body;

    if (req.user.role !== "patient") {
      return res.status(403).json({
        message: "Only patients can create emergency requests",
      });
    }

    if (!emergencyType || !location) {
      return res.status(400).json({
        message: "Emergency type and location are required",
      });
    }
    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        message: "Valid latitude and longitude are required",
      });
    }

    const emergencyRequest = await EmergencyRequest.create({
      patient: req.user.id,
      emergencyType,
      description,
      location,
      coordinates: {
        latitude,
        longitude,
      },
    });

    return res.status(201).json({
      message: "Emergency request created successfully",
      emergencyRequest,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to create emergency request",
      error: error.message,
    });
  }
});

router.get("/pending", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "hospital") {
      return res.status(403).json({
        message: "Only hospitals can view pending requests",
      });
    }

    const requests = await EmergencyRequest.find({
      status: "pending",
      assignedHospital: null,
    }).populate("patient", "name phone email");

    return res.status(200).json({
      message: "Pending emergency requests fetched successfully",
      count: requests.length,
      requests,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch pending requests",
      error: error.message,
    });
  }
});

router.patch("/:id/accept", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "hospital") {
      return res.status(403).json({
        message: "Only hospitals can accept emergency requests",
      });
    }

    // JWT id is the hospital document ID
    const hospital = await Hospital.findById(req.user.id);

    if (!hospital) {
      return res.status(404).json({
        message: "Hospital not found",
      });
    }

    // Atomically accept only a pending, unassigned request
    const emergencyRequest = await EmergencyRequest.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "pending",
        assignedHospital: null,
      },
      {
        $set: {
          assignedHospital: hospital._id,
          status: "accepted",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("patient", "name phone email");

    if (!emergencyRequest) {
      return res.status(404).json({
        message: "Request not found or already accepted",
      });
    }

    return res.status(200).json({
      message: "Emergency request accepted successfully",
      emergencyRequest,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid emergency request ID",
      });
    }

    return res.status(500).json({
      message: "Failed to accept emergency request",
      error: error.message,
    });
  }
});

router.get("/assigned", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "hospital") {
      return res.status(403).json({
        message: "Only hospitals can view assigned requests",
      });
    }

    const requests = await EmergencyRequest.find({
      assignedHospital: req.user.id,
    }).populate("patient", "name phone email");

    return res.status(200).json({
      message: "Assigned emergency requests fetched successfully",
      count: requests.length,
      requests,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch assigned requests",
      error: error.message,
    });
  }
});

router.patch("/:id/status", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "hospital") {
      return res.status(403).json({
        success: false,
        message: "Only hospitals can update request status",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid emergency request ID",
      });
    }

    const { status } = req.body;
    const allowedStatuses = ["in-progress", "completed"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be in-progress or completed",
      });
    }

    const request = await EmergencyRequest.findOne({
      _id: req.params.id,
      assignedHospital: req.user.id,
      status: { $in: ["accepted", "in-progress"] },
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Active assigned emergency request not found",
      });
    }

    request.status = status;

    // Agar trip complete ho gayi toh timestamp save karo aur ambulance wapas free karo
    if (status === "completed") {
      request.completedAt = new Date();

      if (request.assignedAmbulance) {
        await Ambulance.findByIdAndUpdate(request.assignedAmbulance, {
          $set: {
            status: "available",
            assignedEmergency: null,
          },
        });
      }
    }

    await request.save();

    return res.status(200).json({
      success: true,
      message: `Emergency request marked as ${status}`,
      request,
    });
  } catch (error) {
    console.error("Update Status Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update emergency request status",
      error: error.message,
    });
  }
});

// POST /api/emergency/sos (Public - 1-Click Guest SOS, No JWT required)
router.post("/sos", async (req, res) => {
  try {
    const {
      guestName,
      guestPhone,
      emergencyType,
      description,
      location,
      latitude,
      longitude,
    } = req.body;

    // 1. Required fields check
    if (!guestPhone || latitude === undefined || longitude === undefined) {
      return res.status(400).json({
        success: false,
        message: "guestPhone, latitude, and longitude are required.",
      });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    // 2. Numeric & range validation for coordinates
    if (
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Valid numeric latitude (-90 to 90) and longitude (-180 to 180) are required.",
      });
    }

    // 3. Create Guest SOS Request matching updated EmergencyRequest schema
    const sosRequest = await EmergencyRequest.create({
      isGuest: true,
      patient: null,
      guestName: guestName?.trim() || "Guest User",
      guestPhone: String(guestPhone).trim(),
      emergencyType: emergencyType?.trim() || "General Emergency",
      description: description?.trim() || "1-Click Guest SOS triggered",
      location: location?.trim() || `Lat: ${lat}, Lng: ${lng}`,
      coordinates: {
        latitude: lat,
        longitude: lng,
      },
      status: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Guest SOS request created successfully.",
      data: sosRequest,
    });
  } catch (error) {
    console.error("Guest SOS Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating SOS request.",
    });
  }
});

// Find nearest available ambulance
router.get("/:id/nearest-ambulance", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid emergency request ID",
      });
    }

    const emergency = await EmergencyRequest.findById(req.params.id);

    if (!emergency) {
      return res.status(404).json({
        message: "Emergency request not found",
      });
    }

    // Security check: null-safe for Guest SOS
    const isOwner =
      !emergency.isGuest &&
      emergency.patient &&
      emergency.patient.toString() === req.user.id;
    const isStaff = ["hospital", "admin"].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return res.status(403).json({
        message: "Not authorized to access this emergency request",
      });
    }

    // Check patient GPS coordinates (Number.isFinite handles NaN & null)
    if (
      !emergency.coordinates ||
      !Number.isFinite(emergency.coordinates.latitude) ||
      !Number.isFinite(emergency.coordinates.longitude)
    ) {
      return res.status(400).json({
        message: "Valid patient GPS coordinates not available",
      });
    }

    // Get all available ambulances with valid GPS coordinates
    const ambulances = await Ambulance.find({
      status: "available",
      "location.latitude": { $ne: null },
      "location.longitude": { $ne: null },
    }).populate("hospital", "hospitalName city");

    if (ambulances.length === 0) {
      return res.status(404).json({
        message: "No available ambulances found",
      });
    }

    // Calculate distance for each ambulance
    const nearestAmbulances = ambulances
      .filter(
        (amb) =>
          amb.location &&
          Number.isFinite(amb.location.latitude) &&
          Number.isFinite(amb.location.longitude)
      )
      .map((ambulance) => {
        const distance = calculateDistance(
          emergency.coordinates.latitude,
          emergency.coordinates.longitude,
          ambulance.location.latitude,
          ambulance.location.longitude
        );

        return {
          ambulance,
          distance: Number(distance.toFixed(2)),
        };
      });

    if (nearestAmbulances.length === 0) {
      return res.status(404).json({
        message: "No ambulances with valid GPS coordinates found",
      });
    }

    // Sort by nearest distance
    nearestAmbulances.sort((a, b) => a.distance - b.distance);

    return res.status(200).json({
      message: "Nearest ambulance found successfully",
      nearestAmbulance: nearestAmbulances[0].ambulance,
      distanceInKm: nearestAmbulances[0].distance,
    });
  } catch (error) {
    console.error("Nearest Ambulance Error:", error);
    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
});

// Assign nearest available ambulance (Atomic & Race-Condition Safe)
router.patch("/:id/assign-ambulance", authMiddleware, async (req, res) => {
  try {
    // 1. Role check: sirf hospital ya admin ambulance assign kar sake
    if (!["hospital", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only hospitals or admins can assign an ambulance",
      });
    }

    // 2. Validate Emergency ObjectId
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid emergency request ID",
      });
    }

    // 3. Emergency request fetch karo
    const emergency = await EmergencyRequest.findById(req.params.id);

    if (!emergency) {
      return res.status(404).json({
        success: false,
        message: "Emergency request not found",
      });
    }

    // Hospital sirf apni accepted request pe hi ambulance assign kare
    if (
      req.user.role === "hospital" &&
      emergency.assignedHospital?.toString() !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "This emergency request is not assigned to your hospital",
      });
    }

    // Request active state me honi chahiye (completed ya cancelled pe nahi)
    if (!["accepted", "in-progress"].includes(emergency.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot assign ambulance when request status is '${emergency.status}'`,
      });
    }

    // Double-assignment block
    if (emergency.assignedAmbulance) {
      return res.status(400).json({
        success: false,
        message: "An ambulance is already assigned to this emergency",
      });
    }

    // Check patient GPS coordinates
    if (
      !emergency.coordinates ||
      !Number.isFinite(emergency.coordinates.latitude) ||
      !Number.isFinite(emergency.coordinates.longitude)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid patient GPS coordinates not available",
      });
    }

    // 4. Saari available ambulances fetch karo
    const availableAmbulances = await Ambulance.find({
      status: "available",
      "location.latitude": { $ne: null },
      "location.longitude": { $ne: null },
    });

    if (availableAmbulances.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No available ambulances found right now",
      });
    }

    // 5. Haversine se distance nikaal kar sort karo
    const sortedAmbulances = availableAmbulances
      .filter(
        (amb) =>
          amb.location &&
          Number.isFinite(amb.location.latitude) &&
          Number.isFinite(amb.location.longitude)
      )
      .map((ambulance) => ({
        ambulance,
        distance: Number(
          calculateDistance(
            emergency.coordinates.latitude,
            emergency.coordinates.longitude,
            ambulance.location.latitude,
            ambulance.location.longitude
          ).toFixed(2)
        ),
      }))
      .sort((a, b) => a.distance - b.distance);

    // 6. Atomic lock loop: sabse paas wali ambulance ko lock karo
    let lockedAmbulance = null;
    let assignedDistance = null;

    for (const item of sortedAmbulances) {
      const updatedAmb = await Ambulance.findOneAndUpdate(
        {
          _id: item.ambulance._id,
          status: "available",
        },
        {
          $set: {
            status: "assigned",
            assignedEmergency: emergency._id,
          },
        },
        { new: true }
      ).populate("hospital", "hospitalName city");

      if (updatedAmb) {
        lockedAmbulance = updatedAmb;
        assignedDistance = item.distance;
        break;
      }
    }

    if (!lockedAmbulance) {
      return res.status(409).json({
        success: false,
        message:
          "Nearby ambulances were just booked by another request, please retry",
      });
    }

    // 7. EmergencyRequest ko atomically update karo (rollback agar fail ho)
    const updatedEmergency = await EmergencyRequest.findOneAndUpdate(
      {
        _id: emergency._id,
        assignedAmbulance: null,
      },
      {
        $set: {
          assignedAmbulance: lockedAmbulance._id,
          status: "in-progress",
          ambulanceAssignedAt: new Date(),
        },
      },
      { new: true }
    )
      .populate("patient", "name phone email")
      .populate(
        "assignedAmbulance",
        "ambulanceNumber driverName driverPhone status"
      );

    // Safety Rollback: agar kisi wajah se emergency update nahi hui toh ambulance free kar do
    if (!updatedEmergency) {
      await Ambulance.findByIdAndUpdate(lockedAmbulance._id, {
        $set: { status: "available", assignedEmergency: null },
      });
      return res.status(409).json({
        success: false,
        message: "Emergency request was already updated, ambulance released",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Nearest ambulance assigned successfully",
      assignedAmbulance: lockedAmbulance,
      distanceInKm: assignedDistance,
      emergencyRequest: updatedEmergency,
    });
  } catch (error) {
    console.error("Assign Ambulance Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to assign ambulance",
      error: error.message,
    });
  }
});

// Auto-match nearest hospitals based on emergencyType & patient GPS
router.get("/:id/matched-hospitals", authMiddleware, async (req, res) => {
  try {
    // 1. Validate Emergency ObjectId
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid emergency request ID",
      });
    }

    const emergency = await EmergencyRequest.findById(req.params.id).lean();
    if (!emergency) {
      return res.status(404).json({
        success: false,
        message: "Emergency request not found",
      });
    }

    // 2. Security check: null-safe for Guest SOS
    const isOwner =
      !emergency.isGuest &&
      emergency.patient &&
      emergency.patient.toString() === req.user.id;
    const isStaff = ["hospital", "admin"].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to access this emergency request",
      });
    }

    // 3. Check patient GPS coordinates
    if (
      !emergency.coordinates ||
      !Number.isFinite(emergency.coordinates.latitude) ||
      !Number.isFinite(emergency.coordinates.longitude)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid patient GPS coordinates not available",
      });
    }

    // 4. Smart resource filter based on emergencyType
    const type = (emergency.emergencyType || "").toLowerCase();
    const filter = {
      emergencyAvailable: true,
      availableBeds: { $gt: 0 },
      "location.latitude": { $ne: null },
      "location.longitude": { $ne: null },
    };

    const requiredResources = ["availableBeds"];

    if (
      type.includes("cardiac") ||
      type.includes("heart") ||
      type.includes("stroke")
    ) {
      filter.availableIcuBeds = { $gt: 0 };
      filter.availableVentilators = { $gt: 0 };
      requiredResources.push("availableIcuBeds", "availableVentilators");
    } else if (
      type.includes("breath") ||
      type.includes("respiratory") ||
      type.includes("oxygen") ||
      type.includes("asthma")
    ) {
      filter.availableOxygenCylinders = { $gt: 0 };
      filter.availableVentilators = { $gt: 0 };
      requiredResources.push(
        "availableOxygenCylinders",
        "availableVentilators"
      );
    } else if (
      type.includes("accident") ||
      type.includes("trauma") ||
      type.includes("fracture") ||
      type.includes("bleed")
    ) {
      filter.traumaCenterAvailable = true;
      filter.bloodBankAvailable = true;
      requiredResources.push("traumaCenterAvailable", "bloodBankAvailable");
    } else if (type.includes("burn")) {
      filter.availableIcuBeds = { $gt: 0 };
      requiredResources.push("availableIcuBeds");
    }

    // Optional manual query overrides (e.g. ?icu=true&oxygen=true&radius=50)
    if (req.query.icu === "true") filter.availableIcuBeds = { $gt: 0 };
    if (req.query.ventilator === "true")
      filter.availableVentilators = { $gt: 0 };
    if (req.query.oxygen === "true")
      filter.availableOxygenCylinders = { $gt: 0 };
    if (req.query.bloodBank === "true") filter.bloodBankAvailable = true;
    if (req.query.traumaCenter === "true") filter.traumaCenterAvailable = true;

    const maxRadius = req.query.radius ? parseFloat(req.query.radius) : 25;

    // 5. Fetch & sort hospitals by distance
    const hospitals = await Hospital.find(filter).select("-password").lean();

    const matchedHospitals = hospitals
      .filter(
        (h) =>
          h.location &&
          Number.isFinite(h.location.latitude) &&
          Number.isFinite(h.location.longitude)
      )
      .map((hospital) => {
        const distance = calculateDistance(
          emergency.coordinates.latitude,
          emergency.coordinates.longitude,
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
        message:
          "No matching hospitals found for this emergency within the radius",
        emergencyType: emergency.emergencyType,
        requiredResources,
      });
    }

    return res.status(200).json({
      success: true,
      emergencyId: emergency._id,
      emergencyType: emergency.emergencyType,
      requiredResources,
      count: matchedHospitals.length,
      bestMatch: matchedHospitals[0],
      hospitals: matchedHospitals,
    });
  } catch (error) {
    console.error("Matched Hospitals Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to match hospitals",
      error: error.message,
    });
  }
});

module.exports = router;