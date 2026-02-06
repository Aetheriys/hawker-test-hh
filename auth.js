import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBFdesQ4M3xf1xeKMD_DZEu0x7ocHq_gl8",
  authDomain: "fed-asg-9a8bf.firebaseapp.com",
  projectId: "fed-asg-9a8bf",
  storageBucket: "fed-asg-9a8bf.firebasestorage.app",
  messagingSenderId: "285158855777",
  appId: "1:285158855777:web:6d75221aa3f461a0ef0620",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const PUBLIC_PAGES = new Set([
  "landingpage.html",
  "login.html",
  "about.html",
  "location.html",
  "index.html",
]);

/** Get current filename (e.g. dashboard.html) */
function getPageName() {
  const file = window.location.pathname.split("/").pop();
  return file || "index.html";
}

/** Set footer year */
function setFooterYear() {
  const yearEl = document.getElementById("year");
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

/** Enable logout from any page containing #logoutBtn */
function initLogout() {
  document.addEventListener("click", async (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    if (target.id !== "logoutBtn") return;

    try {
      await signOut(auth);
      window.location.href = "login.html";
    } catch (err) {
      console.error("Logout failed:", err);
      alert("Logout failed. Please try again.");
    }
  });
}

/** Redirect to login for protected pages if user is not signed in */
function enforceAuthForProtectedPages() {
  const page = getPageName();
  if (PUBLIC_PAGES.has(page)) return;

  onAuthStateChanged(auth, (user) => {
    if (!user) window.location.href = "login.html";
  });
}

/** Start shared auth scripts */
function initAuthShared() {
  setFooterYear();
  initMobileNav();
  initLogout();
  enforceAuthForProtectedPages();
}

initAuthShared();
