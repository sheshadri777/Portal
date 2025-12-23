async function loadDashboard() {
  const res = await fetch("http://localhost:5000/api/dashboard");
  const data = await res.json();

  document.getElementById("totalNotes").textContent = data.totalNotes;
  document.getElementById("averageMarks").textContent = data.averageMarks + "%";
  document.getElementById("attendance").textContent = data.attendance + "%";
  document.getElementById("pendingExams").textContent = data.pendingExams;

  const notesContainer = document.getElementById("recentNotes");
  notesContainer.innerHTML = "";

  data.recentNotes.forEach(note => {
    const el = document.createElement("div");
    el.className = "note-card";

    el.innerHTML = `
      <p class="note-title">${note.title}</p>
      <p class="note-sub">${note.subject}</p>
      <span class="note-date">${note.date}</span>
    `;

    notesContainer.appendChild(el);
  });
}

loadDashboard();
