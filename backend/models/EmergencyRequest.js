const mongoose = require("mongoose");

const emergencyRequestSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: function () {
        return !this.isGuest;
      },
      default: null,
      index: true,
    },

    // --- Guest SOS Fields ---
    isGuest: {
      type: Boolean,
      default: false,
      index: true,
    },

    guestName: {
      type: String,
      trim: true,
      default: "Guest User",
      maxlength: [100, "Guest name cannot exceed 100 characters"],
    },

    guestPhone: {
      type: String,
      trim: true,
      required: function () {
        return this.isGuest;
      },
      maxlength: [20, "Guest phone cannot exceed 20 characters"],
    },
    // ------------------------

    emergencyType: {
      type: String,
      required: [true, "Emergency type is required"],
      trim: true,
      maxlength: [100, "Emergency type cannot exceed 100 characters"],
    },

    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },

    location: {
      type: String,
      required: [true, "Location address is required"],
      trim: true,
      maxlength: [250, "Location cannot exceed 250 characters"],
    },

    coordinates: {
      latitude: {
        type: Number,
        required: [true, "Latitude is required"],
        min: [-90, "Latitude must be between -90 and 90"],
        max: [90, "Latitude must be between -90 and 90"],
      },
      longitude: {
        type: Number,
        required: [true, "Longitude is required"],
        min: [-180, "Longitude must be between -180 and 180"],
        max: [180, "Longitude must be between -180 and 180"],
      },
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "in-progress", "completed", "cancelled"],
      default: "pending",
      index: true,
    },

    assignedHospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      default: null,
      index: true,
    },

    assignedAmbulance: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ambulance",
      default: null,
    },

    acceptedAt: {
      type: Date,
      default: null,
    },

    ambulanceAssignedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Compound index for fast hospital dashboard queries
emergencyRequestSchema.index({ status: 1, assignedHospital: 1, createdAt: -1 });

module.exports = mongoose.model("EmergencyRequest", emergencyRequestSchema);