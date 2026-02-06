import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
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
  return {
    auth: getAuth(app),
    db: getFirestore(app),
  };
}

const { auth, db } = initFirebase();

/** Get element by id (safe) */
function $(id) {
  return document.getElementById(id);
}

/** Set footer year */
function setFooterYear() {
  const yearEl = $("year");
  if (!yearEl) return;
  yearEl.textContent = new Date().getFullYear();
}

/** Enable mobile navigation toggle */
function initMobileNav() {
  const toggleBtn = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".nav");
  if (!toggleBtn || !nav) return;

  toggleBtn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
  });
}

/** Attach logout handler */
function initLogout() {
  const logoutBtn = $("logoutBtn");
  if (!logoutBtn) return;

  logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "login.html";
  });
}

const welcomeTitle = $("welcomeTitle");
const welcomeSub = $("welcomeSub");

const statOrders = $("statOrders");
const statLikes = $("statLikes");
const statReviews = $("statReviews");

/** Update dashboard stats UI */
function setStats({ orders = 0, likes = 0, reviews = 0 }) {
  if (statOrders) statOrders.textContent = String(orders);
  if (statLikes) statLikes.textContent = String(likes);
  if (statReviews) statReviews.textContent = String(reviews);
}

/** Build a friendly display name from email */
function getPrettyNameFromEmail(email) {
  const base = (email || "Customer").split("@")[0];
  return base.charAt(0).toUpperCase() + base.slice(1);
}

/** Render customer dashboard greeting and stats */
function renderCustomerDashboard(user, data) {
  const prettyName = getPrettyNameFromEmail(user.email);

  if (welcomeTitle) welcomeTitle.textContent = `Hi, ${prettyName} 👋`;
  if (welcomeSub) {
    welcomeSub.textContent =
      "Browse stalls, track orders, and explore hawker centres near you.";
  }

  setStats({
    orders: data.ordersCount ?? 3,
    likes: data.likesCount ?? 7,
    reviews: data.reviewsCount ?? 2,
  });
}

/** Load user profile document from Firestore */
async function fetchUserProfile(uid) {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : {};
}

/** Enforce login + route user based on role */
function requireCustomerLogin() {
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.href = "login.html";
      return;
    }

    const data = await fetchUserProfile(user.uid);
    const role = data.role || "customer";

    // Vendors should not see customer dashboard
    if (role === "vendor") {
      window.location.href = "vendor-dashboard.html";
      return;
    }

    renderCustomerDashboard(user, data);
  });
}

/** Start dashboard scripts */
function initDashboard() {
  setFooterYear();
  initMobileNav();
  initLogout();
  requireCustomerLogin();
}

initDashboard();
