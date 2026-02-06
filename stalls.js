import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import {
  getFirestore,
  collection,
  getDocs,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBFdesQ4M3xf1xeKMD_DZEu0x7ocHq_gl8",
  authDomain: "fed-asg-9a8bf.firebaseapp.com",
  projectId: "fed-asg-9a8bf",
  storageBucket: "fed-asg-9a8bf.firebasestorage.app",
  messagingSenderId: "285158855777",
  appId: "1:285158855777:web:6d75221aa3f461a0ef0620",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

function $(id) {
  return document.getElementById(id);
}

function setText(el, text) {
  if (!el) return;
  el.textContent = text ?? "";
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

const yearEl = $("year");
const qEl = $("q");
const centreEl = $("centre");
const sortEl = $("sort");
const resetBtn = $("resetBtn");
const msgEl = $("msg");
const gridEl = $("grid");

let stalls = [];
let centreMap = new Map();

/** Load stalls collection */
async function loadStalls() {
  const qRef = query(collection(db, "stalls"), orderBy("stallName", "asc"));
  const snap = await getDocs(qRef);

  return snap.docs.map((d) => ({
    id: d.id,      // ✅ needed for view page
    ...d.data(),
  }));
}

/** Build centre filter options */
function buildCentreOptions(items) {
  const centres = new Map();

  items.forEach((s) => {
    const id = s.hawkerCentreId || "Unknown";
    const name = s.hawkerCentreName || id;
    centres.set(id, name);
  });

  centreEl.innerHTML = `<option value="all">All centres</option>`;
  [...centres.entries()]
    .sort((a, b) => String(a[1]).localeCompare(String(b[1])))
    .forEach(([id, name]) => {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = name;
      centreEl.appendChild(opt);
    });

  centreMap = centres;
}

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** Apply search/filter/sort */
function getVisibleStalls() {
  const q = (qEl.value || "").trim().toLowerCase();
  const centre = centreEl.value || "all";
  const sort = sortEl.value || "ratingDesc";

  let items = [...stalls];

  if (centre !== "all") {
    items = items.filter((s) => (s.hawkerCentreId || "Unknown") === centre);
  }

  if (q) {
    items = items.filter((s) => {
      const name = String(s.stallName || "").toLowerCase();
      const cuisine = String(s.cuisine || "").toLowerCase();
      const centreName = String(
        s.hawkerCentreName || centreMap.get(s.hawkerCentreId) || ""
      ).toLowerCase();

      return name.includes(q) || cuisine.includes(q) || centreName.includes(q);
    });
  }

  items.sort((a, b) => {
    if (sort === "nameAsc") return String(a.stallName || "").localeCompare(String(b.stallName || ""));
    if (sort === "nameDesc") return String(b.stallName || "").localeCompare(String(a.stallName || ""));
    if (sort === "ratingAsc") return toNum(a.rating) - toNum(b.rating);
    return toNum(b.rating) - toNum(a.rating); // ratingDesc
  });

  return items;
}

/** Card HTML */
function stallCardHTML(s) {
  const name = escapeHtml(s.stallName || "Unnamed Stall");
  const cuisine = escapeHtml(s.cuisine || "Cuisine not set");
  const centreName = escapeHtml(s.hawkerCentreName || centreMap.get(s.hawkerCentreId) || "Unknown centre");
  const rating = (s.rating ?? "") !== "" ? `${escapeHtml(s.rating)}★` : "—";
  const hygiene = escapeHtml(s.hygieneGrade || "—");
  const unit = escapeHtml(s.unit || "");

  const badges = [
    `⭐ ${rating}`,
    `🧼 Grade ${hygiene}`,
    unit ? `📍 ${unit}` : null,
  ].filter(Boolean);

  // ✅ IMPORTANT: go to stall.html (not stalls.html)
  return `
    <article class="stall">
      <div class="stall-top">
        <h3 class="stall-name">${name}</h3>
        <p class="stall-meta">${cuisine} • ${centreName}</p>
        <div class="badges">
          ${badges.map((b) => `<span class="badge">${b}</span>`).join("")}
        </div>
      </div>
      <div class="stall-actions">
        <a class="btn btn-solid" href="stall.html?stallId=${encodeURIComponent(s.id)}">View stall</a>
      </div>
    </article>
  `;
}

function render() {
  const items = getVisibleStalls();

  if (!items.length) {
    setText(msgEl, "No stalls found. Try changing your search/filter.");
    gridEl.innerHTML = "";
    return;
  }

  setText(msgEl, `Showing ${items.length} stall(s).`);
  gridEl.innerHTML = items.map(stallCardHTML).join("");
}

function bindEvents() {
  qEl.addEventListener("input", render);
  centreEl.addEventListener("change", render);
  sortEl.addEventListener("change", render);

  resetBtn.addEventListener("click", () => {
    qEl.value = "";
    centreEl.value = "all";
    sortEl.value = "ratingDesc";
    render();
  });
}

async function init() {
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  setText(msgEl, "Loading stalls…");

  try {
    stalls = await loadStalls();
    buildCentreOptions(stalls);
    bindEvents();
    render();
  } catch (err) {
    console.error(err);
    setText(msgEl, "Failed to load stalls. Check Firestore rules/collection name.");
  }
}

init();
