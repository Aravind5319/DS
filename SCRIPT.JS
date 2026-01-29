// ------------------------ DOM references ------------------------
const root = document.getElementById("pageRoot");
const toggle = document.getElementById("darkToggle");

const cityInput = document.getElementById("cityInput");
const typeSelect = document.getElementById("typeSelect");

const assetType = document.getElementById("assetType");
const assetAge = document.getElementById("assetAge");
const usageLevel = document.getElementById("usageLevel");
const rainLevel = document.getElementById("rainLevel");
const tempRange = document.getElementById("tempRange");

const analyzeBtn = document.querySelector(".primary-btn");

// KPI text elements
const kpiRiskLevel = document.querySelector(".kpi-risk .kpi-value");
const kpiRiskDot = document.querySelector(".kpi-risk .kpi-status-dot");
const kpiRiskScore = document.querySelector(".kpi-score .kpi-value");
const kpiStatusText = document.querySelector(".kpi-status .kpi-value");
const kpiStatusNote = document.querySelector(".kpi-status .kpi-note");

// Chatbot
const chatWindow = document.getElementById("chatWindow");
const chatInput = document.getElementById("chatInput");
const chatSend = document.getElementById("chatSend");

// Map (Leaflet)
let map;
let marker;

// ------------------------ Dark mode toggle ------------------------
if (toggle && root) {
  toggle.addEventListener("click", () => {
    root.classList.toggle("dark-mode");
    root.classList.toggle("light-mode");
    toggle.textContent = root.classList.contains("dark-mode") ? "🌙" : "☀️";
  });
}

// ------------------------ City → coordinates map ------------------------
const cityCoords = {
  kolkata: [22.5726, 88.3639],
  mumbai: [19.076, 72.8777],
  delhi: [28.6139, 77.209],
  chennai: [13.0827, 80.2707],
  bengaluru: [12.9716, 77.5946]
};

function getCoordsForCity(name) {
  if (!name) return cityCoords["kolkata"];
  const key = name.trim().toLowerCase();
  return cityCoords[key] || cityCoords["kolkata"];
}

// ------------------------ Map setup (Leaflet) ------------------------
document.addEventListener("DOMContentLoaded", () => {
  const mapEl = document.getElementById("map");
  if (!mapEl) return;

  const [lat, lng] = getCoordsForCity("kolkata");

  map = L.map("map").setView([lat, lng], 11);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);

  marker = L.marker([lat, lng])
    .addTo(map)
    .bindPopup("Example infrastructure location")
    .openPopup();
});

// ------------------------ Mock risk engine ------------------------
function calculateMockRisk() {
  const city = (cityInput.value || "").toLowerCase();
  const type = (assetType.value || "road").toLowerCase();
  const age = Number(assetAge.value || 0);
  const usage = usageLevel.value || "low";
  const rain = Number(rainLevel.value || 0);
  const temp = tempRange.value || "";

  let score = 20;

  // Age factor
  if (age > 10 && age <= 30) score += 15;
  else if (age > 30) score += 30;

  // Usage factor
  if (usage === "medium") score += 10;
  if (usage === "high") score += 25;

  // Rainfall factor (mm)
  if (rain > 500) score += 25;
  else if (rain > 200) score += 10;

  // Temperature factor (simple demo)
  if (temp.includes("45") || temp.includes("50")) score += 10;

  // City tweak (coastal/river)
  if (
    city.includes("kolkata") ||
    city.includes("mumbai") ||
    city.includes("chennai")
  ) {
    score += 5;
  }

  // Type factor
  if (type === "bridge") score += 10;

  // Clamp 0–100
  score = Math.max(0, Math.min(100, score));
  return Math.round(score);
}

function riskLevelFromScore(score) {
  if (score < 40) return "Low";
  if (score < 70) return "Medium";
  return "High";
}

function statusFromScore(score) {
  if (score < 40) return { label: "Safe", note: "Routine monitoring" };
  if (score < 70) return { label: "Warning", note: "Plan inspection soon" };
  return { label: "Action Required", note: "Inspect within 7 days" };
}

// ------------------------ Update KPI UI ------------------------
function updateRiskUI() {
  const score = calculateMockRisk();
  const level = riskLevelFromScore(score);
  const status = statusFromScore(score);

  if (kpiRiskScore) kpiRiskScore.textContent = score + "%";
  if (kpiRiskLevel) kpiRiskLevel.textContent = level;
  if (kpiStatusText) kpiStatusText.textContent = status.label;
  if (kpiStatusNote) kpiStatusNote.textContent = status.note;

  if (kpiRiskDot) {
    kpiRiskDot.classList.remove("risk-high-dot");
    if (score >= 70) {
      kpiRiskDot.classList.add("risk-high-dot");
    }
  }
}

// ------------------------ Update map using city + type ------------------------
function updateMapLocation() {
  if (!map || !marker) return;

  const cityName = cityInput.value;
  const baseCoords = getCoordsForCity(cityName); // [lat, lng]

  const type = (typeSelect.value || "").toLowerCase();
  let lat = baseCoords[0];
  let lng = baseCoords[1];

  // Small offset by type so user sees a visible change
  if (type === "road") {
    lat += 0.03;
  } else if (type === "tunnel") {
    lng -= 0.03;
  }

  marker.setLatLng([lat, lng]);
  marker.setPopupContent(
    "Demo location for: " + typeSelect.value + " · " + (cityName || "Kolkata")
  );
  map.setView([lat, lng], 11);
}

// ------------------------ Analyze button ------------------------
if (analyzeBtn) {
  analyzeBtn.addEventListener("click", () => {
    updateRiskUI();
    updateMapLocation();
    addMessage(
      "Risk metrics and map location updated based on the latest input values.",
      true
    );
  });
}

// ------------------------ Simple chatbot ------------------------
function addMessage(text, isBot) {
  if (!chatWindow) return;
  const div = document.createElement("div");
  div.className = "chat-msg" + (isBot ? " bot" : "");
  div.textContent = (isBot ? "Bot: " : "You: ") + text;
  chatWindow.appendChild(div);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

if (chatSend && chatInput) {
  chatSend.addEventListener("click", () => {
    const text = chatInput.value.trim();
    if (!text) return;
    addMessage(text, false);

    const reply =
      "This is a demo response. In the real system, AI would use your inputs (city, age, usage, climate) to explain risk and suggest maintenance.";
    addMessage(reply, true);

    chatInput.value = "";
  });

  chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      chatSend.click();
    }
  });
}
