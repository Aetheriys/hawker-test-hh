document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  const year = $("year");
  if (year) year.textContent = new Date().getFullYear();

  const stallSel = $("stallSel");
  const ratingSel = $("ratingSel");
  const comment = $("comment");
  const anon = $("anon");
  const fbForm = $("fbForm");
  const formMsg = $("formMsg");

  const q = $("q");
  const sort = $("sort");
  const list = $("list");
  const listMsg = $("listMsg");
  const clearBtn = $("clearBtn");

  // Demo stall list (swap to Firestore later)
  const stalls = [
    "Chicken Rice",
    "Gabe's Cai Fan",
    "Mookata",
    "Nasi Lemak",
    "Drinks & Desserts"
  ];

  stalls.forEach((s) => {
    const opt = document.createElement("option");
    opt.value = s;
    opt.textContent = s;
    stallSel.appendChild(opt);
  });

  // Demo store (localStorage)
  const KEY = "hawkerhub_feedback";
  const load = () => JSON.parse(localStorage.getItem(KEY) || "[]");
  const save = (arr) => localStorage.setItem(KEY, JSON.stringify(arr));

  function normalize(v){ return String(v || "").toLowerCase().trim(); }

  function render(){
    const text = normalize(q.value);
    let data = load();

    if (text) {
      data = data.filter(x =>
        normalize(x.stall).includes(text) || normalize(x.comment).includes(text)
      );
    }

    const mode = sort.value;
    data.sort((a,b)=>{
      if (mode === "newest") return b.ts - a.ts;
      if (mode === "oldest") return a.ts - b.ts;
      if (mode === "ratingHigh") return b.rating - a.rating;
      if (mode === "ratingLow") return a.rating - b.rating;
      return 0;
    });

    if (data.length === 0){
      list.innerHTML = "";
      listMsg.textContent = "No feedback yet.";
      return;
    }

    listMsg.textContent = `${data.length} submission(s).`;
    list.innerHTML = data.map((x)=>`
      <div class="item">
        <div class="item-top">
          <h3 class="item-title">${x.stall}</h3>
          <span class="pill">${x.rating}★</span>
        </div>
        <p class="item-meta">${new Date(x.ts).toLocaleString()} • ${x.anon ? "Anonymous" : "User"}</p>
        <p class="item-meta">${x.comment}</p>
      </div>
    `).join("");
  }

  fbForm.addEventListener("submit", (e) => {
    e.preventDefault();
    formMsg.textContent = "";

    const stall = stallSel.value;
    const rating = Number(ratingSel.value);
    const text = comment.value.trim();

    if (!stall || !rating || !text){
      formMsg.textContent = "Please fill in all fields.";
      return;
    }

    const data = load();
    data.push({
      stall,
      rating,
      comment: text,
      anon: anon.checked,
      ts: Date.now()
    });
    save(data);

    fbForm.reset();
    formMsg.textContent = "Feedback submitted (demo).";
    render();
  });

  q.addEventListener("input", render);
  sort.addEventListener("change", render);

  clearBtn.addEventListener("click", () => {
    localStorage.removeItem(KEY);
    render();
  });

  render();
});
