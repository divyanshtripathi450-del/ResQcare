const mongoose = require("mongoose");

const hospitalSchema = new mongoose.Schema(
  {
    hospitalName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    // GPS location for nearest-hospital distance calculation
    location: {
      latitude: {
        type: Number,
        default: null,
        min: -90,
        max: 90,
      },
      longitude: {
        type: Number,
        default: null,
        min: -180,
        max: 180,
      },
    },

    emergencyAvailable: {
      type: Boolean,
      default: true,
    },

    // General Beds
    totalBeds: {
      type: Number,
      required: true,
      min: 0,
    },

    availableBeds: {
      type: Number,
      required: true,
      min: 0,
    },

    // Critical Emergency Resources
    totalIcuBeds: {
      type: Number,
      default: 0,
      min: 0,
    },

    availableIcuBeds: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalVentilators: {
      type: Number,
      default: 0,
      min: 0,
    },

    availableVentilators: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalOxygenCylinders: {
      type: Number,
      default: 0,
      min: 0,
    },

    availableOxygenCylinders: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Extra Emergency Facilities
    bloodBankAvailable: {
      type: Boolean,
      default: false,
    },

    traumaCenterAvailable: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Hospital", hospitalSchema);