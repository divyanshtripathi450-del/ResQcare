
const mongoose = require("mongoose");

const ambulanceSchema = new mongoose.Schema(
  {
    ambulanceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
    },

    driverName: {
      type: String,
      required: true,
      trim: true,
    },

    driverPhone: {
      type: String,
      required: true,
      trim: true,
    },

    location: {
      latitude: {
        type: Number,
        required: true,
        min: -90,
        max: 90,
      },
      longitude: {
        type: Number,
        required: true,
        min: -180,
        max: 180,
      },
    },

    status: {
      type: String,
      enum: ["available", "assigned", "on-trip", "offline"],
      default: "available",
    },
  
  assignedEmergency: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "EmergencyRequest",
  default: null,
},
  },
    { timestamps: true }
     
);

module.exports = mongoose.model("Ambulance", ambulanceSchema);
