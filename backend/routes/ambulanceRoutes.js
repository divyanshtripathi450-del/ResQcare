
const express = require("express");
const router = express.Router();

const Ambulance = require("../models/Ambulance");
const authMiddleware = require("../middleware/authMiddleware");

// 1. Register a new ambulance
router.post("/register", authMiddleware, async (req, res) => {
    try {
        const {
            ambulanceNumber,
            hospital,
            driverName,
            driverPhone,
            latitude,
            longitude
        } = req.body;

        const ambulance = new Ambulance({
            ambulanceNumber,
            hospital,
            driverName,
            driverPhone,
            location: {
                latitude,
                longitude
            }
        });

        await ambulance.save();

        res.status(201).json({
            success: true,
            message: "Ambulance registered successfully",
            ambulance
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// 2. Get all ambulances
router.get("/", authMiddleware, async (req, res) => {
    try {
        const ambulances = await Ambulance.find()
            .populate("hospital", "hospitalName city");

        res.status(200).json({
            success: true,
            count: ambulances.length,
            ambulances
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// 3. Get available ambulances
router.get("/available", authMiddleware, async (req, res) => {
    try {
        const ambulances = await Ambulance.find({
            status: "available"
        });

        res.status(200).json({
            success: true,
            count: ambulances.length,
            ambulances
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// 4. Update ambulance status
router.patch("/:id/status", authMiddleware, async (req, res) => {
    try {
        const { status } = req.body;

        const ambulance = await Ambulance.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        );

        if (!ambulance) {
            return res.status(404).json({
                success: false,
                message: "Ambulance not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Ambulance status updated",
            ambulance
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
