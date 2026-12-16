require("dotenv").config();

console.log("JWT SECRET LOADED:", !!process.env.JWT_SECRET);

const dns = require("dns");

dns.setServers([
    "8.8.8.8",
    "1.1.1.1"
]);

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

connectDB();

app.listen(PORT, () => {
    console.log(`ResQcare server running on port ${PORT}`);
});