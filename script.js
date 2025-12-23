// Check authentication
const user = JSON.parse(localStorage.getItem('user') || '{}');
if (!user.id || user.role !== 'student') {
  window.location.href = 'login.html';
}

// Get student ID from logged-in user
const studentRecord = user.id; // This will be mapped to student ID

// Global state
let currentSection = 'dashboard';
const API_BASE = 'http://localhost:5000/api';
let studentId = null;

// Get student ID from user
async function getStudentId() {
  try {
    // Find student record by user ID
    const res = await fetch(`${API_BASE}/student-by-user?userId=${user.id}`);
    if (!res.ok) {
      console.error('Student record not found');
      return null;
    }
    const data = await res.json();
    if (data.student) {
      studentId = data.student.id;
      return data.student.id;
    }
  } catch (error) {
    console.error('Error getting student ID:', error);
  }
  return null;
}

// Update navbar with student name
document.querySelector('.logo-sub').textContent = user.name || 'Student';

function logout() {
  localStorage.clear();
  window.location.href = 'login.html';
}

// Navigation
function navigateTo(section) {
  currentSection = section;
  
  // Update active nav item
  document.querySelectorAll('.nav-links li').forEach(li => {
    li.classList.remove('active');
  });
  
  const navItems = document.querySelectorAll('.nav-links li');
  const navMap = { 'dashboard': 0, 'notes': 1, 'exams': 2, 'marks': 3, 'attendance': 4 };
  if (navMap[section] !== undefined) {
    navItems[navMap[section]].classList.add('active');
  }
  
  // Update active section
  document.querySelectorAll('.section').forEach(sec => {
    sec.classList.remove('active');
  });
  
  document.getElementById(`${section}-section`).classList.add('active');
  
  // Load section data
  switch(section) {
    case 'dashboard':
      loadDashboard();
      break;
    case 'notes':
      loadNotes();
      break;
    case 'exams':
      loadExams();
      break;
    case 'marks':
      loadMarks();
      break;
    case 'attendance':
      loadAttendance();
      break;
  }
}

// Dashboard
async function loadDashboard() {
  if (!studentId) {
    await getStudentId();
  }
  
  if (!studentId) {
    showError('Student record not found. Please contact your teacher.');
    return;
  }
  
  try {
    const res = await fetch(`${API_BASE}/dashboard?studentId=${studentId}`);
    const data = await res.json();

    document.getElementById("totalNotes").textContent = data.totalNotes;
    document.getElementById("averageMarks").textContent = data.averageMarks + "%";
    document.getElementById("attendance").textContent = data.attendance + "%";
    document.getElementById("pendingExams").textContent = data.pendingExams;

    // Display student's classes
    const classesContainer = document.getElementById("myClasses");
    classesContainer.innerHTML = "";
    
    if (data.classes && data.classes.length > 0) {
      data.classes.forEach(cls => {
        const el = document.createElement("div");
        el.className = "class-item";
        el.innerHTML = `
          <div class="class-info">
            <span class="class-name">${cls.name}</span>
            <span class="class-code">${cls.code}</span>
          </div>
        `;
        classesContainer.appendChild(el);
      });
    } else {
      classesContainer.innerHTML = '<p class="empty-state" style="font-size: 14px;">No classes enrolled yet.</p>';
    }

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
  } catch (error) {
    console.error('Error loading dashboard:', error);
    showError('Failed to load dashboard data. Please make sure the server is running.');
  }
}

// Notes
async function loadNotes() {
  if (!studentId) await getStudentId();
  
  try {
    const res = await fetch(`${API_BASE}/notes?studentId=${studentId}`);
    const data = await res.json();
    
    const container = document.getElementById('notesContainer');
    container.innerHTML = '';
    
    if (data.notes.length === 0) {
      container.innerHTML = '<p class="empty-state">No notes available yet. Add your first note!</p>';
      return;
    }
    
    data.notes.forEach(note => {
      const noteCard = document.createElement('div');
      noteCard.className = 'note-item';
      noteCard.innerHTML = `
        <div class="note-item-header">
          <h4>${note.title}</h4>
          <span class="note-badge">${note.subject}</span>
        </div>
        <p class="note-desc">${note.description || 'No description'}</p>
        ${note.fileName ? `<p class="file-info">📎 <a href="http://localhost:5000${note.fileUrl}" target="_blank">${note.fileName}</a></p>` : ''}
        <div class="note-item-footer">
          <span>📅 ${note.date}</span>
          <span>👤 ${note.author}</span>
        </div>
      `;
      container.appendChild(noteCard);
    });
  } catch (error) {
    console.error('Error loading notes:', error);
    showError('Failed to load notes.');
  }
}

// Notes modal functions removed - students can only view notes sent by teachers

// Exams
let currentExamData = null;

async function loadExams() {
  if (!studentId) await getStudentId();
  
  try {
    const res = await fetch(`${API_BASE}/student/exams?studentId=${studentId}`);
    const data = await res.json();
    
    const container = document.getElementById('examsContainer');
    container.innerHTML = '';
    
    if (data.exams.length === 0) {
      container.innerHTML = '<p class="empty-state">No exams available yet.</p>';
      return;
    }
    
    data.exams.forEach(exam => {
      const examCard = document.createElement('div');
      examCard.className = 'exam-card';
      examCard.innerHTML = `
        <div class="exam-header">
          <h4>${exam.title}</h4>
          <span class="exam-badge ${exam.submitted ? 'completed' : 'pending'}">${exam.submitted ? '✓ Submitted' : '⏳ Pending'}</span>
        </div>
        <p class="exam-class">${exam.className}</p>
        <div class="exam-details">
          <span>📝 ${exam.questions.length} questions</span>
          <span>⏱️ ${exam.duration} minutes</span>
          <span>📊 ${exam.totalMarks} marks</span>
        </div>
        ${exam.submitted 
          ? `<div class="exam-result">Score: ${exam.grade}/${exam.totalMarks}</div>` 
          : `<button class="btn-primary btn-sm" onclick="startExam(${exam.id})">Start Exam</button>`
        }
      `;
      container.appendChild(examCard);
    });
  } catch (error) {
    console.error('Error loading exams:', error);
    showError('Failed to load exams.');
  }
}

async function startExam(examId) {
  try {
    const res = await fetch(`${API_BASE}/exams/${examId}`);
    currentExamData = await res.json();
    
    const header = document.getElementById('examHeader');
    header.innerHTML = `
      <h2>${currentExamData.title}</h2>
      <div class="exam-info-bar">
        <span>Duration: ${currentExamData.duration} minutes</span>
        <span>Total Marks: ${currentExamData.totalMarks}</span>
        <span id="timer" class="timer">Time Left: ${currentExamData.duration}:00</span>
      </div>
    `;
    
    const content = document.getElementById('examContent');
    content.innerHTML = currentExamData.questions.map((q, idx) => `
      <div class="exam-question">
        <div class="question-header">
          <strong>Question ${idx + 1}</strong>
          <span class="q-marks">(${q.marks} marks)</span>
        </div>
        <p class="question-text">${q.question}</p>
        <textarea class="exam-answer" data-question-id="${idx}" placeholder="Write your answer here..." rows="4"></textarea>
      </div>
    `).join('');
    
    document.getElementById('takeExamModal').style.display = 'block';
    startTimer(currentExamData.duration);
  } catch (error) {
    console.error('Error starting exam:', error);
    showError('Failed to start exam.');
  }
}

let timerInterval;
function startTimer(minutes) {
  let timeLeft = minutes * 60;
  
  timerInterval = setInterval(() => {
    timeLeft--;
    
    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    document.getElementById('timer').textContent = `Time Left: ${mins}:${secs.toString().padStart(2, '0')}`;
    
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      alert('Time is up! Submitting your exam...');
      submitExam();
    }
  }, 1000);
}

function closeTakeExamModal() {
  if (confirm('Are you sure you want to close? Your progress will be lost.')) {
    clearInterval(timerInterval);
    document.getElementById('takeExamModal').style.display = 'none';
  }
}

async function submitExam() {
  if (!studentId) await getStudentId();
  
  const answerInputs = document.querySelectorAll('.exam-answer');
  const answers = Array.from(answerInputs).map(input => ({
    questionId: parseInt(input.dataset.questionId) + 1,
    answer: input.value
  }));
  
  try {
    const res = await fetch(`${API_BASE}/student/exams/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        examId: currentExamData.id,
        studentId: studentId,
        answers
      })
    });
    
    if (res.ok) {
      clearInterval(timerInterval);
      document.getElementById('takeExamModal').style.display = 'none';
      alert('Exam submitted successfully!');
      loadExams();
    } else {
      const error = await res.json();
      alert(error.error || 'Failed to submit exam');
    }
  } catch (error) {
    console.error('Error submitting exam:', error);
    alert('Failed to submit exam');
  }
}

// Marks
async function loadMarks() {
  if (!studentId) await getStudentId();
  
  try {
    const res = await fetch(`${API_BASE}/marks?studentId=${studentId}`);
    const data = await res.json();
    
    document.getElementById('totalExams').textContent = data.totalExams;
    document.getElementById('avgPercentage').textContent = data.averagePercentage + '%';
    
    // Render marks table
    const marksTable = document.getElementById('marksTable');
    marksTable.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Subject</th>
            <th>Exam</th>
            <th>Marks</th>
            <th>Grade</th>
          </tr>
        </thead>
        <tbody>
          ${data.marks.map(mark => `
            <tr>
              <td>${mark.subject}</td>
              <td>${mark.exam}</td>
              <td>${mark.obtained}/${mark.maxMarks} (${mark.percentage}%)</td>
              <td><span class="grade-badge grade-${mark.grade.replace('+', 'plus')}">${mark.grade}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    
    // Render subject-wise marks
    const subjectMarks = document.getElementById('subjectMarks');
    subjectMarks.innerHTML = data.subjectWiseMarks.map(subject => `
      <div class="subject-mark-item">
        <div class="subject-mark-header">
          <span class="subject-name">${subject.subject}</span>
          <span class="subject-avg">${subject.average}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${subject.average}%"></div>
        </div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading marks:', error);
    showError('Failed to load marks.');
  }
}

// Attendance
async function loadAttendance() {
  if (!studentId) await getStudentId();
  
  try {
    const res = await fetch(`${API_BASE}/attendance?studentId=${studentId}`);
    const data = await res.json();
    
    document.getElementById('overallPercentage').textContent = data.overallPercentage + '%';
    document.getElementById('totalClassesCount').textContent = data.totalClasses;
    document.getElementById('attendedCount').textContent = data.totalAttended;
    document.getElementById('absentCount').textContent = data.totalAbsent;
    document.getElementById('overallProgress').style.width = data.overallPercentage + '%';
    
    // Render attendance table
    const attendanceTable = document.getElementById('attendanceTable');
    attendanceTable.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Subject</th>
            <th>Total Classes</th>
            <th>Attended</th>
            <th>Percentage</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${data.attendance.map(att => `
            <tr>
              <td>${att.subject}</td>
              <td>${att.totalClasses}</td>
              <td>${att.attended}</td>
              <td>
                <div class="att-progress">
                  <div class="progress-bar small">
                    <div class="progress-fill" style="width: ${att.percentage}%"></div>
                  </div>
                  <span>${att.percentage.toFixed(2)}%</span>
                </div>
              </td>
              <td><span class="status-badge status-${att.status.toLowerCase()}">${att.status}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (error) {
    console.error('Error loading attendance:', error);
    showError('Failed to load attendance.');
  }
}

// Utility functions
function showError(message) {
  alert('Error: ' + message);
}

function showSuccess(message) {
  alert('Success: ' + message);
}

// Event listeners
document.querySelectorAll('.nav-links li').forEach((li, index) => {
  const sections = ['dashboard', 'notes', 'exams', 'marks', 'attendance'];
  li.addEventListener('click', () => navigateTo(sections[index]));
});

// Close modal when clicking outside
window.onclick = function(event) {
  const modal = document.getElementById('addNoteModal');
  if (event.target === modal) {
    closeAddNoteModal();
  }
}

// Search functionality for notes
document.getElementById('notesSearch')?.addEventListener('input', (e) => {
  const searchTerm = e.target.value.toLowerCase();
  const noteItems = document.querySelectorAll('.note-item');
  
  noteItems.forEach(item => {
    const text = item.textContent.toLowerCase();
    item.style.display = text.includes(searchTerm) ? 'block' : 'none';
  });
});

// Initialize
getStudentId().then(() => {
  loadDashboard();
});
