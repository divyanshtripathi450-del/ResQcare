const express = require("express");
const cors = require("cors");
const userRoutes = require("./routes/userRoutes");
const emergencyRoutes = require("./routes/emergencyRoutes");

const hospitalRoutes = require("./routes/hospitalRoutes");
const ambulanceRoutes = require("./routes/ambulanceRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to ResQcare API"
    });
});

// Health check route
app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "ResQcare server is running"
    });
});

app.use("/api/users", userRoutes);
app.use("/api/emergency", emergencyRoutes);
app.use("/api/hospitals", hospitalRoutes);
app.use("/api/ambulances", ambulanceRoutes);

module.exports = app;