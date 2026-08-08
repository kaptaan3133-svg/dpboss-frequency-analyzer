const express = require("express");
const cors = require("cors");
const axios = require("axios");
const cheerio = require("cheerio");

const app = express();
const PORT = process.env.PORT || 10000;

app.use(cors());
app.use(express.json());

const SOURCE_URL = "https://dpbossss.boston/";

// ===============================
// HOME / STATUS
// ===============================
app.get("/", (req, res) => {
  res.json({
    status: "online",
    message: "DPBoss Historical Frequency Analyzer API is running",
    version: "2.0"
  });
});

// ===============================
// HEALTH CHECK
// ===============================
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "DPBoss Historical Frequency Analyzer"
  });
});

// ===============================
// SOURCE CHECK
// ===============================
app.get("/api/source", async (req, res) => {
  try {
    const response = await axios.get(SOURCE_URL, {
      timeout: 15000,
      headers: {
        "User-Agent": "Mozilla/5.0",
        "Accept": "text/html,application/xhtml+xml"
      }
    });

    res.json({
      ok: true,
      source: SOURCE_URL,
      httpStatus: response.status,
      pageSize: response.data.length
    });

  } catch (error) {
    res.status(502).json({
      ok: false,
      error: "Source website could not be reached",
      details: error.message
    });
  }
});

// ===============================
// FREQUENCY FUNCTION
// ===============================
function frequency(values) {
  const counts = {};

  values.forEach(value => {
    const key = String(value);

    if (!counts[key]) {
      counts[key] = 0;
    }

    counts[key]++;
  });

  return Object.entries(counts)
    .map(([value, count]) => ({
      value,
      frequency: count
    }))
    .sort((a, b) => b.frequency - a.frequency);
}

// ===============================
// PAGE PARSER
// ===============================
function parsePage(html) {

  const $ = cheerio.load(html);

  const jodis = [];
  const panels = [];
  const digits = [];

  $("table tr").each((index, row) => {

    const text = $(row)
      .find("th, td")
      .text()
      .replace(/\s+/g, " ")
      .trim();

    if (!text) return;

    // Find 2-digit values
    const twoDigit = text.match(/\b\d{2}\b/g) || [];

    // Find 3-digit values
    const threeDigit = text.match(/\b\d{3}\b/g) || [];

    twoDigit.forEach(number => {
      jodis.push(number);

      number.split("").forEach(digit => {
        digits.push(digit);
      });
    });

    threeDigit.forEach(number => {
      panels.push(number);

      number.split("").forEach(digit => {
        digits.push(digit);
      });
    });

  });

  return {
    jodis,
    panels,
    digits
  };
}

// ===============================
// HISTORICAL STATISTICS
// ===============================
app.get("/api/analyze", async (req, res) => {

  try {

    const date =
      req.query.date ||
      new Date().toISOString().slice(0, 10);

    const market =
      req.query.market ||
      "all";

    const limit =
      Math.min(
        Math.max(
          Number(req.query.limit) || 60,
          10
        ),
        500
      );

    const response = await axios.get(SOURCE_URL, {
      timeout: 15000,

      headers: {
        "User-Agent": "Mozilla/5.0",
        "Accept": "text/html,application/xhtml+xml"
      }
    });

    const parsed = parsePage(response.data);

    const jodiFrequency =
      frequency(parsed.jodis).slice(0, 20);

    const panelFrequency =
      frequency(parsed.panels).slice(0, 20);

    const digitFrequency =
      frequency(parsed.digits).slice(0, 10);

    res.json({

      ok: true,

      market,

      selectedDate: date,

      day:
        new Date(date + "T00:00:00")
          .toLocaleDateString(
            "en-IN",
            { weekday: "long" }
          ),

      source: SOURCE_URL,

      historicalRecords: {
        jodiValues: parsed.jodis.length,
        panelValues: parsed.panels.length,
        digitValues: parsed.digits.length
      },

      statistics: {

        jodiFrequency,

        panelFrequency,

        digitFrequency

      },

      note:
        "These are historical frequency statistics only. " +
        "They are not guaranteed future-result predictions."

    });

  } catch (error) {

    console.error(error);

    res.status(502).json({

      ok: false,

      error:
        "Historical data could not be read.",

      details:
        error.message

    });

  }

});

// ===============================
// START SERVER
// ===============================
app.listen(
  PORT,
  "0.0.0.0",
  () => {

    console.log(
      `Server running on port ${PORT}`
    );

  }
);
