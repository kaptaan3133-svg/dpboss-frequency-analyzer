const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 10000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    status: "online",
    message: "DPBoss Frequency Analyzer API is running"
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "DPBoss Frequency Analyzer"
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
