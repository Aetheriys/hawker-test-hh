/* =========================
   Customer Login + Signup
   ========================= */

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

/* =========================
   Firebase Setup
   ========================= */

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
const db = getFirestore(app);

/* =========================
   DOM Helpers
   ========================= */

/** Get element by id */
function $(id) {
  return document.getElementById(id);
}

/** Set element text safely */
function setText(el, text) {
  if (!el) return;
  el.textContent = text ?? "";
}

/** Show message with ok/err */
function showMsg(el, msg, type = "") {
  if (!el) return;
  el.classList.remove("ok", "err");
  if (type) el.classList.add(type);
  setText(el, msg);
}

/* =========================
   Elements
   ========================= */

const yearEl = $("year");

const accessBtns = document.querySelectorAll(".access-btn");

const loginForm = $("loginForm");
const emailEl = $("email");
const passwordEl = $("password");
const rememberEl = $("remember");
const loginMsgEl = $("loginMsg");
const forgotLink = $("forgotLink");

const signupToggle = $("signupToggle");
const signupBox = $("signupBox");
const signupBtn = $("signupBtn");
const signupMsgEl = $("signupMsg");
const suNameEl = $("suName");
const suEmailEl = $("suEmail");
const suPasswordEl = $("suPassword");
const suConfirmEl = $("suConfirm");

/* =========================
   Access Toggle
   ========================= */

/** Switch access (customer/vendor) */
function setAccess(type) {
  accessBtns.forEach((btn) => {
    const active = btn.dataset.access === type;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  // Keep vendor button, but redirect to vendor.html
  if (type === "vendor") {
    window.location.href = "vendor.html";
  }
}

/* =========================
   Firestore user doc
   ========================= */

/** Ensure customer doc exists in users/{uid} */
async function ensureCustomerDoc(user, fullName = "") {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    await setDoc(
      ref,
      {
        email: user.email || "",
        role: "customer",
        fullName: fullName || user.displayName || "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } else {
    await setDoc(ref, { updatedAt: serverTimestamp() }, { merge: true });
  }
}

/* =========================
   Signup Toggle
   ========================= */

/** Toggle signup form display */
function toggleSignup() {
  signupBox?.classList.toggle("hidden");
  showMsg(signupMsgEl, "", "");
}

/* =========================
   Customer Login
   ========================= */

/** Handle customer login */
async function handleLogin(e) {
  e.preventDefault();
  showMsg(loginMsgEl, "", "");

  const email = (emailEl?.value || "").trim();
  const password = passwordEl?.value || "";

  if (!email || !password) {
    return showMsg(loginMsgEl, "Please enter email and password.", "err");
  }

  try {
    await setPersistence(
      auth,
      rememberEl?.checked ? browserLocalPersistence : browserSessionPersistence
    );

    const cred = await signInWithEmailAndPassword(auth, email, password);
    await ensureCustomerDoc(cred.user);

    showMsg(loginMsgEl, "Login successful ✅", "ok");
    window.location.href = "dashboard.html";
  } catch (err) {
    console.error(err);
    showMsg(loginMsgEl, err?.message || "Login failed.", "err");
  }
}

/* =========================
   Customer Signup
   ========================= */

/** Validate signup inputs */
function validateSignup({ name, email, pw, confirm }) {
  if (!name || !email || !pw || !confirm) return "Please fill in all sign up fields.";
  if (pw.length < 6) return "Password must be at least 6 characters.";
  if (pw !== confirm) return "Passwords do not match.";
  return null;
}

/** Handle customer signup */
async function handleSignup() {
  showMsg(signupMsgEl, "", "");

  const name = (suNameEl?.value || "").trim();
  const email = (suEmailEl?.value || "").trim();
  const pw = suPasswordEl?.value || "";
  const confirm = suConfirmEl?.value || "";

  const errText = validateSignup({ name, email, pw, confirm });
  if (errText) return showMsg(signupMsgEl, errText, "err");

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, pw);
    await updateProfile(cred.user, { displayName: name });

    await setDoc(
      doc(db, "users", cred.user.uid),
      {
        email,
        role: "customer",
        fullName: name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    showMsg(signupMsgEl, "Account created ✅ Redirecting...", "ok");
    window.location.href = "dashboard.html";
  } catch (err) {
    console.error(err);
    showMsg(signupMsgEl, err?.message || "Signup failed.", "err");
  }
}

/* =========================
   Forgot Password
   ========================= */

/** Send reset password email */
async function handleForgotPassword(e) {
  e.preventDefault();
  showMsg(loginMsgEl, "", "");

  const email = (emailEl?.value || "").trim();
  if (!email) {
    return showMsg(loginMsgEl, "Enter your email first, then click forgot password.", "err");
  }

  try {
    await sendPasswordResetEmail(auth, email);
    showMsg(loginMsgEl, "Password reset email sent ✅ Check your inbox.", "ok");
  } catch (err) {
    console.error(err);
    showMsg(loginMsgEl, err?.message || "Failed to send reset email.", "err");
  }
}

/* =========================
   Boot
   ========================= */

function init() {
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  accessBtns.forEach((btn) => {
    btn.addEventListener("click", () => setAccess(btn.dataset.access));
  });

  signupToggle?.addEventListener("click", (e) => {
    e.preventDefault();
    toggleSignup();
  });

  loginForm?.addEventListener("submit", handleLogin);
  signupBtn?.addEventListener("click", handleSignup);

  forgotLink?.addEventListener("click", handleForgotPassword);
}

init();
