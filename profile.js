import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

/** Initialize Firebase app + services */
function initFirebase() {
  const firebaseConfig = {
    apiKey: "AIzaSyBFdesQ4M3xf1xeKMD_DZEu0x7ocHq_gl8",
    authDomain: "fed-asg-9a8bf.firebaseapp.com",
    projectId: "fed-asg-9a8bf",
    storageBucket: "fed-asg-9a8bf.firebasestorage.app",
    messagingSenderId: "285158855777",
    appId: "1:285158855777:web:6d75221aa3f461a0ef0620",
  };

  const app = initializeApp(firebaseConfig);
  return { auth: getAuth(app), db: getFirestore(app) };
}

const { auth, db } = initFirebase();

/** Get element by id */
function $(id) {
  return document.getElementById(id);
}

/** Set message text + style */
function setMsg(text, type = "") {
  const el = $("formMsg");
  if (!el) return;
  el.textContent = text || "";
  el.classList.remove("ok", "err");
  if (type) el.classList.add(type);
}

const fullNameEl = $("fullName");
const phoneEl = $("phone");
const addressEl = $("address");
const dietaryEl = $("dietary");
const cuisineEl = $("cuisine");
const bioEl = $("bio");

const emailEl = $("email");
const uidEl = $("uid");
const roleEl = $("role");
const updatedAtEl = $("updatedAt");

const btnSave = $("btnSave");
const btnReload = $("btnReload");

let currentUser = null;

/** Fill form fields from Firestore data */
function populateForm(data) {
  if (fullNameEl) fullNameEl.value = data.fullName || "";
  if (phoneEl) phoneEl.value = data.phone || "";
  if (addressEl) addressEl.value = data.address || "";
  if (dietaryEl) dietaryEl.value = data.dietary || "";
  if (cuisineEl) cuisineEl.value = data.favouriteCuisine || "";
  if (bioEl) bioEl.value = data.bio || "";
}

/** Collect form fields into an object */
function getFormData() {
  return {
    fullName: (fullNameEl?.value || "").trim(),
    phone: (phoneEl?.value || "").trim(),
    address: (addressEl?.value || "").trim(),
    dietary: dietaryEl?.value || "",
    favouriteCuisine: cuisineEl?.value || "",
    bio: (bioEl?.value || "").trim(),
  };
}

/** Basic validation for profile */
function validateProfile(data) {
  if (!data.fullName) return "Please enter your full name.";
  if (data.phone && !/^\d{8}$/.test(data.phone)) {
    return "Phone number should be 8 digits (Singapore).";
  }
  return null;
}

/** Load user doc from Firestore */
async function loadProfile(uid) {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : {};
}

/** Save user doc to Firestore (merge) */
async function saveProfile(uid, payload) {
  const ref = doc(db, "users", uid);
  await setDoc(
    ref,
    {
      ...payload,
      role: "customer",
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

/** Render account info*/
function renderAccountInfo(user, data) {
  if (emailEl) emailEl.textContent = user.email || "—";
  if (uidEl) uidEl.textContent = user.uid || "—";
  if (roleEl) roleEl.textContent = data.role || "customer";

  const ts = data.updatedAt;
  if (updatedAtEl) {
    if (ts?.toDate) updatedAtEl.textContent = ts.toDate().toLocaleString();
    else updatedAtEl.textContent = "—";
  }
}

/** Reload profile from Firestore into form */
async function handleReload() {
  if (!currentUser) return;
  setMsg("Loading profile...", "");

  try {
    const data = await loadProfile(currentUser.uid);

    // If vendor accidentally comes here
    if (data.role === "vendor") {
      window.location.href = "vendor-dashboard.html";
      return;
    }

    populateForm(data);
    renderAccountInfo(currentUser, data);
    setMsg("Profile loaded.", "ok");
  } catch (err) {
    console.error(err);
    setMsg("Failed to load profile.", "err");
  }
}

/** Save profile to Firestore */
async function handleSave() {
  if (!currentUser) return;

  const data = getFormData();
  const errMsg = validateProfile(data);
  if (errMsg) return setMsg(errMsg, "err");

  setMsg("Saving...", "");

  try {
    await saveProfile(currentUser.uid, data);
    setMsg("Saved successfully ✅", "ok");
    await handleReload();
  } catch (err) {
    console.error(err);
    setMsg("Save failed. Please try again.", "err");
  }
}

/**button handlers */
function bindEvents() {
  btnReload?.addEventListener("click", handleReload);
  btnSave?.addEventListener("click", handleSave);
}

/**profile page logic */
function initProfile() {
  bindEvents();

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.href = "login.html";
      return;
    }

    currentUser = user;
    await handleReload();
  });
}

initProfile();
