document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  const year = $("year");
  if (year) year.textContent = new Date().getFullYear();

  const q = $("q");
  const grade = $("grade");
  const sort = $("sort");
  const resetBtn = $("resetBtn");
  const grid = $("grid");
  const msg = $("msg");

  // Demo NEA-ish dataset (swap to Firestore later)
  const records = [
    {
      name: "Chicken Rice",
      centre: "Maxwell Hawker Centre",
      grade: "A",
      lastInspection: "2026-01-12",
      note: "Clean prep area, proper food storage."
    },
    {
      name: "Gabe's Cai Fan",
      centre: "Maxwell Hawker Centre",
      grade: "A",
      lastInspection: "2025-12-21",
      note: "Good hygiene practices observed."
    },
    {
      name: "Mookata",
      centre: "One Punggol",
      grade: "B",
      lastInspection: "2025-11-15",
      note: "Minor issues: improve waste handling."
    }
  ];

  function normalize(v){ return String(v||"").toLowerCase().trim(); }

  function matches(r){
    const text = normalize(q.value);
    const gradeVal = grade.value;

    const textOk =
      !text ||
      normalize(r.name).includes(text) ||
      normalize(r.centre).includes(text);

    const gradeOk = gradeVal === "all" ? true : r.grade === gradeVal;

    return textOk && gradeOk;
  }

  function sortList(list){
    const mode = sort.value;
    return [...list].sort((a,b)=>{
      if (mode === "latest") return new Date(b.lastInspection) - new Date(a.lastInspection);
      if (mode === "oldest") return new Date(a.lastInspection) - new Date(b.lastInspection);
      if (mode === "nameAsc") return a.name.localeCompare(b.name);
      if (mode === "nameDesc") return b.name.localeCompare(a.name);
      return 0;
    });
  }

  function card(r){
    return `
      <article class="nea-card">
        <div class="nea-top">
          <h3 class="nea-name">${r.name}</h3>
          <span class="grade">Grade ${r.grade}</span>
        </div>
        <p class="nea-meta">📍 ${r.centre}</p>
        <p class="nea-meta">🗓 Last inspection: ${r.lastInspection}</p>
        <p class="note">${r.note}</p>
      </article>
    `;
  }

  function render(){
    const list = sortList(records.filter(matches));

    if (list.length === 0){
      grid.innerHTML = "";
      msg.textContent = "No records match your filters.";
      return;
    }

    msg.textContent = `${list.length} record(s) found.`;
    grid.innerHTML = list.map(card).join("");
  }

  resetBtn.addEventListener("click", () => {
    q.value = "";
    grade.value = "all";
    sort.value = "latest";
    render();
  });

  q.addEventListener("input", render);
  grade.addEventListener("change", render);
  sort.addEventListener("change", render);

  render();
});
