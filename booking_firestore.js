import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  collection,
  query,
  where,
  getDocs,
  limit,
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {

  /** Select one element */
  const $ = (sel) => document.querySelector(sel);

  /** Select many elements (array) */
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  /** Initialize Firebase services */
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

  const views = ["view-book", "view-success", "view-check", "view-cancel"];

  /** Show one view and set tab active state */
  function showView(id) {
    views.forEach((v) => document.getElementById(v)?.classList.toggle("active", v === id));
    $$(".tab-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.view === id));
  }

  /** Bind tabs and data-go navigation buttons */
  function bindViewNavigation() {
    $$(".tab-btn").forEach((btn) => btn.addEventListener("click", () => showView(btn.dataset.view)));

    document.addEventListener("click", (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;

      const go = t.getAttribute("data-go");
      if (!go) return;

      if (go === "view-map") window.location.href = "map.html";
      else showView(go);
    });
  }

  /* =========================
     Form Elements
     ========================= */

  const bkDate = $("#bkDate");
  const bkTime = $("#bkTime");
  const bkPax = $("#bkPax");
  const bkName = $("#bkName");
  const bkPhone = $("#bkPhone");
  const bkEmail = $("#bkEmail");

  const sumPax = $("#sumPax");
  const sumNeeded = $("#sumNeeded");
  const sumDate = $("#sumDate");
  const sumTime = $("#sumTime");
  const sumSeats = $("#sumSeats");

  const seatGrid = $("#seatGrid");

  const ROWS = 10;
  const COLS = 16;

  let selectedSeats = [];
  let bookedSet = new Set();
  let unsubscribeSlot = null;
  let currentBookingDocId = null;

  /** Set default date field to today */
  function setDefaultDate() {
    if (!bkDate) return;
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    bkDate.value = `${yyyy}-${mm}-${dd}`;
  }

  /** Get pax value clamped 1..16 */
  function getPax() {
    const v = parseInt(bkPax?.value || "1", 10);
    return Math.max(1, Math.min(16, Number.isNaN(v) ? 1 : v));
  }

  /** Convert pax to seats needed (1 seat = 4 pax) */
  function seatsNeededForPax(pax) {
    return Math.ceil(pax / 4);
  }

  /** Format yyyy-mm-dd -> d Mon yyyy */
  function formatDate(yyyyMmDd) {
    const [y, m, d] = yyyyMmDd.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${d} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
  }

  /** Normalize time string for document ID usage */
  function normalizeTimeForId(timeStr) {
    return timeStr.replace(/\s+/g, "").replace(/:/g, "");
  }

  /** Build Firestore slot doc id: YYYY-MM-DD_TIME */
  function slotId() {
    return `${bkDate.value}_${normalizeTimeForId(bkTime.value)}`;
  }

  /** Return seat row type (bookable/free) */
  function rowType(r) {
    return r <= 1 || r >= 8 ? "bookable" : "free";
  }

  /** Create seat label like A1, A2... */
  function seatLabel(r, c) {
    const letter = String.fromCharCode(65 + r);
    return `${letter}${c + 1}`;
  }

  /** Update booking summary panel */
  function updateSummary() {
    const pax = getPax();
    const needed = seatsNeededForPax(pax);

    if (sumPax) sumPax.textContent = String(pax);
    if (sumNeeded) sumNeeded.textContent = String(needed);
    if (sumDate) sumDate.textContent = bkDate?.value ? formatDate(bkDate.value) : "—";
    if (sumTime) sumTime.textContent = bkTime?.value || "—";
    if (sumSeats) sumSeats.textContent = selectedSeats.length ? selectedSeats.join(", ") : "—";
  }

  /** Enforce seat selection limit based on pax */
  function enforceSeatLimit() {
    const needed = seatsNeededForPax(getPax());

    // Trim extra if pax reduced
    while (selectedSeats.length > needed) {
      const label = selectedSeats.pop();
      document.querySelector(`.seat[data-label="${label}"]`)?.classList.remove("selected");
    }

    const reached = selectedSeats.length >= needed;

    document.querySelectorAll(".seat.bookable").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const isSelected = el.classList.contains("selected");
      const isBooked = el.classList.contains("booked");
      el.classList.toggle("disabled", (reached && !isSelected) || isBooked);
    });

    updateSummary();
  }

  /** Paint booked seats based on live Firestore slot data */
  function paintBookedSeatsFromFirestore(newBooked) {
    bookedSet = newBooked;

    document.querySelectorAll(".seat.bookable").forEach((el) => {
      const label = el.dataset.label;
      const isBooked = bookedSet.has(label);

      el.classList.toggle("booked", isBooked);
      el.classList.toggle("disabled", isBooked);

      // Remove selection if someone else booked it
      if (isBooked) {
        el.classList.remove("selected");
        selectedSeats = selectedSeats.filter((s) => s !== label);
      }
    });

    enforceSeatLimit();
  }

  /** Build the seat grid UI */
  function buildGrid() {
    if (!seatGrid) return;

    seatGrid.innerHTML = "";
    selectedSeats = [];

    for (let r = 0; r < ROWS; r++) {
      const row = document.createElement("div");
      row.className = "seat-row";

      for (let c = 0; c < COLS; c++) {
        const seat = document.createElement("div");
        const type = rowType(r);
        const label = seatLabel(r, c);

        seat.className = `seat ${type}`;
        seat.dataset.label = label;

        if (type === "free") {
          seat.classList.add("disabled");
        } else {
          if (bookedSet.has(label)) {
            seat.classList.add("booked", "disabled");
          } else {
            seat.addEventListener("click", () => {
              if (seat.classList.contains("disabled") || seat.classList.contains("booked")) return;

              const needed = seatsNeededForPax(getPax());

              if (seat.classList.contains("selected")) {
                seat.classList.remove("selected");
                selectedSeats = selectedSeats.filter((s) => s !== label);
              } else {
                if (selectedSeats.length >= needed) return;
                seat.classList.add("selected");
                selectedSeats.push(label);
              }

              enforceSeatLimit();
            });
          }
        }

        row.appendChild(seat);
      }

      seatGrid.appendChild(row);
    }

    updateSummary();
    enforceSeatLimit();
  }

  /** Start realtime listener on current slot */
  function startSlotListener() {
    if (!bkDate?.value || !bkTime?.value) return;

    if (unsubscribeSlot) unsubscribeSlot();

    const ref = doc(db, "slots", slotId());

    unsubscribeSlot = onSnapshot(
      ref,
      (snap) => {
        const arr = snap.exists() ? snap.data().bookedSeats || [] : [];
        paintBookedSeatsFromFirestore(new Set(arr));
      },
      (err) => console.error("Slot listener error:", err)
    );
  }

  /** Generate a simple 6-digit booking id */
  function randomId() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  /** Paint booking status pill styling */
  function paintStatus(el, status) {
    if (!el) return;
    el.textContent = status;

    if (status === "Cancelled") {
      el.style.background = "rgba(239,68,68,0.12)";
      el.style.borderColor = "rgba(239,68,68,0.35)";
    } else {
      el.style.background = "rgba(34,197,94,0.12)";
      el.style.borderColor = "rgba(34,197,94,0.35)";
    }
  }

  /** Fill cancel view details */
  function fillCancelDetails(b) {
    $("#cxName").textContent = b?.name || "—";
    $("#cxPhone").textContent = b?.phone || "—";
    $("#cxPax").textContent = b ? String(b.pax) : "—";
    $("#cxSeats").textContent = b?.seats ? b.seats.join(", ") : "—";
    $("#cxDate").textContent = b?.date ? formatDate(b.date) : "—";
    $("#cxTime").textContent = b?.time || "—";
    $("#cxId").textContent = currentBookingDocId || "—";
    paintStatus($("#cxStatus"), b?.status || "—");
  }

  /** Bind pax stepper buttons and input */
  function bindPaxControls() {
    $("#paxMinus")?.addEventListener("click", () => {
      bkPax.value = String(Math.max(1, getPax() - 1));
      enforceSeatLimit();
    });

    $("#paxPlus")?.addEventListener("click", () => {
      bkPax.value = String(Math.min(16, getPax() + 1));
      enforceSeatLimit();
    });

    bkPax?.addEventListener("input", () => {
      bkPax.value = String(getPax());
      enforceSeatLimit();
    });
  }

  /** Bind date/time/refresh/reset handlers */
  function bindSlotControls() {
    bkDate?.addEventListener("change", () => {
      startSlotListener();
      buildGrid();
    });

    bkTime?.addEventListener("change", () => {
      startSlotListener();
      buildGrid();
    });

    $("#btnFindSeats")?.addEventListener("click", () => {
      startSlotListener();
      buildGrid();
    });

    $("#btnResetSeats")?.addEventListener("click", buildGrid);
  }

  /** Handle confirm booking (Firestore transaction) */
  async function handleConfirmBooking() {
    const pax = getPax();
    const needed = seatsNeededForPax(pax);

    if (!bkName.value.trim() || !bkPhone.value.trim()) {
      alert("Please enter Name and Phone Number.");
      return;
    }

    if (selectedSeats.length !== needed) {
      alert(`Please select exactly ${needed} seat(s). (1 seat = 4 pax)`);
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      alert("Please login first.");
      window.location.href = "login.html";
      return;
    }

    const slotRef = doc(db, "slots", slotId());
    const bookingsCol = collection(db, "bookings");

    try {
      const bookingId = randomId();
      const nameLower = bkName.value.trim().toLowerCase();

      await runTransaction(db, async (tx) => {
        const snap = await tx.get(slotRef);
        const data = snap.exists() ? snap.data() : { bookedSeats: [] };

        const currentBooked = new Set(data.bookedSeats || []);

        for (const s of selectedSeats) {
          if (currentBooked.has(s)) throw new Error(`Seat ${s} already booked. Please reselect.`);
        }

        const updated = Array.from(new Set([...(data.bookedSeats || []), ...selectedSeats]));

        tx.set(
          slotRef,
          { bookedSeats: updated, updatedAt: serverTimestamp() },
          { merge: true }
        );

        const bookingDocRef = doc(bookingsCol);
        currentBookingDocId = bookingDocRef.id;

        tx.set(bookingDocRef, {
          userId: user.uid,
          bookingId,
          name: bkName.value.trim(),
          nameLower,
          phone: bkPhone.value.trim(),
          email: (bkEmail?.value || "").trim(),
          pax,
          seats: selectedSeats.slice(),
          date: bkDate.value,
          time: bkTime.value,
          slotDocId: slotId(),
          status: "Confirmed",
          createdAt: serverTimestamp(),
        });
      });

      // Success view
      $("#okName").textContent = bkName.value.trim();
      $("#okPhone").textContent = bkPhone.value.trim();
      $("#okPax").textContent = String(pax);
      $("#okSeats").textContent = selectedSeats.join(", ");
      $("#okDate").textContent = formatDate(bkDate.value);
      $("#okTime").textContent = bkTime.value;
      $("#okId").textContent = currentBookingDocId || "—";

      showView("view-success");
    } catch (err) {
      console.error(err);
      alert(err.message || "Booking failed. Try again.");
      startSlotListener();
      buildGrid();
    }
  }

  /** Bind confirm booking button */
  function bindConfirmButton() {
    $("#btnConfirm")?.addEventListener("click", handleConfirmBooking);
  }

  /** Handle check booking (Firestore query) */
  async function handleCheckBooking() {
    const name = $("#ckName").value.trim();
    const phone = $("#ckPhone").value.trim();

    if (!name || !phone) {
      alert("Please enter Name and Phone Number.");
      return;
    }

    const nameLower = name.toLowerCase();

    try {
      const qy = query(
        collection(db, "bookings"),
        where("phone", "==", phone),
        where("nameLower", "==", nameLower),
        limit(10)
      );

      const snap = await getDocs(qy);
      if (snap.empty) {
        alert("No booking found.");
        return;
      }

      let best = null;
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        const t = data.createdAt?.toMillis ? data.createdAt.toMillis() : 0;
        if (!best || t > best.t) best = { id: docSnap.id, data, t };
      });

      if (!best) {
        alert("No booking found.");
        return;
      }

      currentBookingDocId = best.id;
      const b = best.data;

      $("#cdName").textContent = b.name;
      $("#cdPhone").textContent = b.phone;
      $("#cdPax").textContent = String(b.pax);
      $("#cdSeats").textContent = (b.seats || []).join(", ");
      $("#cdDate").textContent = formatDate(b.date);
      $("#cdTime").textContent = b.time;
      $("#cdId").textContent = best.id;

      paintStatus($("#cdStatus"), b.status);
      fillCancelDetails(b);

      showView("view-check");
    } catch (err) {
      console.error(err);
      alert("Check booking failed. Try again.");
    }
  }

  /** Bind check booking button */
  function bindCheckButton() {
    $("#btnCheck")?.addEventListener("click", handleCheckBooking);
  }

  /** Handle cancel booking (Firestore transaction removes seats) */
  async function handleCancelBooking() {
    if (!currentBookingDocId) {
      alert("Please check your booking first.");
      return;
    }

    const bookingRef = doc(db, "bookings", currentBookingDocId);

    try {
      await runTransaction(db, async (tx) => {
        const bSnap = await tx.get(bookingRef);
        if (!bSnap.exists()) throw new Error("Booking not found.");

        const b = bSnap.data();
        if (b.status === "Cancelled") throw new Error("This booking is already cancelled.");

        const slotRef = doc(db, "slots", b.slotDocId);
        const sSnap = await tx.get(slotRef);

        const slotData = sSnap.exists() ? sSnap.data() : { bookedSeats: [] };
        const set = new Set(slotData.bookedSeats || []);
        (b.seats || []).forEach((seat) => set.delete(seat));

        tx.set(
          slotRef,
          { bookedSeats: Array.from(set), updatedAt: serverTimestamp() },
          { merge: true }
        );

        tx.update(bookingRef, { status: "Cancelled", cancelledAt: serverTimestamp() });
      });

      $("#cancelPopup")?.classList.remove("hidden");
    } catch (err) {
      console.error(err);
      alert(err.message || "Cancel failed.");
    }
  }

  /** Bind cancel booking button */
  function bindCancelButton() {
    $("#btnCancel")?.addEventListener("click", handleCancelBooking);
  }

  /** Start the seat booking page */
  function initBookingPage() {
    bindViewNavigation();
    setDefaultDate();
    bindPaxControls();
    bindSlotControls();
    bindConfirmButton();
    bindCheckButton();
    bindCancelButton();

    onAuthStateChanged(auth, (user) => {
      if (!user) {
        window.location.href = "login.html";
        return;
      }
      startSlotListener();
      buildGrid();
      updateSummary();
    });
  }

  initBookingPage();
});
