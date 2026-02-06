import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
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

const params = new URLSearchParams(window.location.search);
const stallId = params.get("stallId");

async function loadStall() {
  const nameEl = document.getElementById("name");
  const metaEl = document.getElementById("meta");
  const ratingEl = document.getElementById("rating");
  const gradeEl = document.getElementById("grade");
  const unitEl = document.getElementById("unit");

  if (!stallId) {
    nameEl.textContent = "No stallId provided.";
    return;
  }

  try {
    const ref = doc(db, "stalls", stallId);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      nameEl.textContent = "Stall not found.";
      return;
    }

    const s = snap.data();

    // ✅ Match your Firestore field names
    nameEl.textContent = s.stallName ?? "Unnamed stall";
    metaEl.textContent = `${s.cuisine ?? ""} • ${s.hawkerCentreName ?? ""}`;
    ratingEl.textContent = `⭐ ${s.rating ?? "-"}`;
    gradeEl.textContent = `🧼 Hygiene Grade: ${s.hygieneGrade ?? "-"}`;
    unitEl.textContent = `📍 ${s.unit ?? "-"}`;
  } catch (err) {
    console.error(err);
    nameEl.textContent = "Failed to load stall (check console).";
  }
}

loadStall();
