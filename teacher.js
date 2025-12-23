// Check authentication
const user = JSON.parse(localStorage.getItem('user') || '{}');
if (!user.id || user.role !== 'teacher') {
  window.location.href = 'login.html';
}

const API_BASE = 'http://localhost:5000/api';
let currentSection = 'classes';
let teacherClasses = [];
let teacherStudents = [];

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  initializeTeacherPortal();
});

function initializeTeacherPortal() {
  // Set teacher name
  document.getElementById('teacherName').textContent = user.name;
  
  // Setup navigation
  document.querySelectorAll('.nav-links li').forEach((li, index) => {
    const sections = ['classes', 'students', 'attendance', 'notes', 'exams', 'marks'];
    if (index < sections.length) {
      li.addEventListener('click', () => navigateTo(sections[index]));
    }
  });
  
  // Setup form listeners
  setupFormListeners();
  
  // Load initial data
  loadClasses();
}

function setupFormListeners() {
  // Add Class Form
  const addClassForm = document.getElementById('addClassForm');
  if (addClassForm) {
    addClassForm.addEventListener('submit', handleAddClass);
  }
  
  // Add Student Form
  const addStudentForm = document.getElementById('addStudentForm');
  if (addStudentForm) {
    addStudentForm.addEventListener('submit', handleAddStudent);
  }
  
  // Add Note Form
  const addNoteForm = document.getElementById('addNoteFormTeacher');
  if (addNoteForm) {
    addNoteForm.addEventListener('submit', handleAddNote);
  }
  
  // Create Exam Form
  const createExamForm = document.getElementById('createExamForm');
  if (createExamForm) {
    createExamForm.addEventListener('submit', handleCreateExam);
  }
  
  // Add Marks Form
  const addMarksForm = document.getElementById('addMarksForm');
  if (addMarksForm) {
    addMarksForm.addEventListener('submit', handleAddMarks);
  }
}

function navigateTo(section) {
  currentSection = section;
  
  document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
  document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
  
  const navItems = document.querySelectorAll('.nav-links li');
  const navMap = { 'classes': 0, 'students': 1, 'attendance': 2, 'notes': 3, 'exams': 4, 'marks': 5 };
  if (navMap[section] !== undefined) {
    navItems[navMap[section]].classList.add('active');
  }
  
  document.getElementById(`${section}-section`).classList.add('active');
  
  switch(section) {
    case 'classes': loadClasses(); break;
    case 'students': loadStudents(); break;
    case 'attendance': loadAttendanceView(); break;
    case 'notes': loadTeacherNotes(); break;
    case 'exams': loadExams(); break;
    case 'marks': loadTeacherMarks(); break;
  }
}

function logout() {
  localStorage.clear();
  window.location.href = 'login.html';
}

// Classes Management
async function loadClasses() {
  try {
    const res = await fetch(`${API_BASE}/teacher/classes?teacherId=${user.id}`);
    const data = await res.json();
    teacherClasses = data.classes;
    
    const container = document.getElementById('classesList');
    if (teacherClasses.length === 0) {
      container.innerHTML = '<p class="empty-state">No classes yet. Add your first class!</p>';
      return;
    }
    
    container.innerHTML = teacherClasses.map(cls => `
      <div class="class-card">
        <h3>${cls.name}</h3>
        <p>Code: ${cls.code}</p>
        <p>Semester: ${cls.semester}</p>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading classes:', error);
  }
}

function showAddClassModal() {
  document.getElementById('addClassModal').style.display = 'block';
}

function closeAddClassModal() {
  document.getElementById('addClassModal').style.display = 'none';
  document.getElementById('addClassForm').reset();
}

async function handleAddClass(e) {
  e.preventDefault();
  
  const classData = {
    teacherId: user.id,
    name: document.getElementById('className').value,
    code: document.getElementById('classCode').value,
    semester: document.getElementById('classSemester').value
  };
  
  try {
    const res = await fetch(`${API_BASE}/teacher/classes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(classData)
    });
    
    if (res.ok) {
      closeAddClassModal();
      loadClasses();
      alert('Class added successfully!');
    } else {
      alert('Failed to add class');
    }
  } catch (error) {
    console.error('Error adding class:', error);
    alert('Failed to add class');
  }
}

// Students Management
async function loadStudents() {
  try {
    const res = await fetch(`${API_BASE}/teacher/students?teacherId=${user.id}`);
    const data = await res.json();
    teacherStudents = data.students;
    
    const container = document.getElementById('studentsList');
    if (teacherStudents.length === 0) {
      container.innerHTML = '<p class="empty-state">No students yet. Add your first student!</p>';
      return;
    }
    
    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Roll Number</th>
            <th>Classes</th>
          </tr>
        </thead>
        <tbody>
          ${teacherStudents.map(student => `
            <tr>
              <td>${student.name}</td>
              <td>${student.rollNumber}</td>
              <td>${student.classes.length} classes</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (error) {
    console.error('Error loading students:', error);
  }
}

async function showAddStudentModal() {
  // Load classes first
  await loadStudentClassSelect();
  document.getElementById('addStudentModal').style.display = 'block';
}

function closeAddStudentModal() {
  document.getElementById('addStudentModal').style.display = 'none';
  document.getElementById('addStudentForm').reset();
  document.getElementById('studentSelectionContainer').innerHTML = '';
}

async function loadAvailableStudentsForClass() {
  const classId = parseInt(document.getElementById('studentClassSelect').value);
  if (!classId) {
    document.getElementById('studentSelectionContainer').innerHTML = '';
    return;
  }
  
  try {
    const res = await fetch(`${API_BASE}/teacher/available-students`);
    const data = await res.json();
    
    // Filter out students already in this class
    const availableStudents = data.students.filter(s => !s.classes.includes(classId));
    
    const container = document.getElementById('studentSelectionContainer');
    
    if (availableStudents.length === 0) {
      container.innerHTML = '<p class="info-text" style="margin-top: 15px;">All registered students are already in this class</p>';
      return;
    }
    
    container.innerHTML = `
      <div class="form-group" style="margin-top: 20px;">
        <label>Select Students</label>
        <div id="studentsList" style="margin-top: 10px;">
          ${availableStudents.map(student => `
            <div class="attendance-row" style="margin-bottom: 10px;">
              <div class="student-info-att">
                <span class="student-name-att">${student.name}</span>
                <span class="student-roll-att">${student.username}</span>
              </div>
              <div class="attendance-buttons">
                <button type="button" class="att-btn present-btn" onclick="toggleStudentSelection(${student.id}, this)">
                  ✓ Select
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } catch (error) {
    console.error('Error loading students:', error);
  }
}

function toggleStudentSelection(studentId, button) {
  button.classList.toggle('active');
  button.dataset.studentId = studentId;
}

async function loadStudentClassSelect() {
  if (teacherClasses.length === 0) {
    const res = await fetch(`${API_BASE}/teacher/classes?teacherId=${user.id}`);
    const data = await res.json();
    teacherClasses = data.classes;
  }
  
  const select = document.getElementById('studentClassSelect');
  select.innerHTML = '<option value="">Select a class</option>' +
    teacherClasses.map(cls => `
      <option value="${cls.id}">${cls.name} (${cls.code})</option>
    `).join('');
}

async function handleAddStudent(e) {
  e.preventDefault();
  
  const classId = parseInt(document.getElementById('studentClassSelect').value);
  
  if (!classId) {
    alert('Please select a class');
    return;
  }
  
  // Get all selected students
  const selectedButtons = document.querySelectorAll('.att-btn.active[data-student-id]');
  const studentIds = Array.from(selectedButtons).map(btn => parseInt(btn.dataset.studentId));
  
  if (studentIds.length === 0) {
    alert('Please select at least one student');
    return;
  }
  
  try {
    // Add each student to the class
    const promises = studentIds.map(studentId => 
      fetch(`${API_BASE}/teacher/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, classId })
      })
    );
    
    await Promise.all(promises);
    
    closeAddStudentModal();
    loadStudents();
    alert(`${studentIds.length} student(s) added to class successfully!`);
  } catch (error) {
    console.error('Error adding students:', error);
    alert('Failed to add students to class');
  }
}

// Attendance Management
async function loadAttendanceView() {
  const select = document.getElementById('attendanceClassSelect');
  select.innerHTML = '<option value="">Select a class</option>' +
    teacherClasses.map(cls => `<option value="${cls.id}">${cls.name}</option>`).join('');
}

async function loadAttendanceStudents() {
  const classId = parseInt(document.getElementById('attendanceClassSelect').value);
  if (!classId) {
    document.getElementById('attendanceContainer').innerHTML = '';
    return;
  }
  
  const studentsInClass = teacherStudents.filter(s => s.classes.includes(classId));
  
  const container = document.getElementById('attendanceContainer');
  container.innerHTML = `
    <div class="card" style="margin-top: 20px;">
      <h3>Mark Attendance - ${new Date().toDateString()}</h3>
      <div id="attendanceList">
        ${studentsInClass.map(student => `
          <div class="attendance-row">
            <div class="student-info-att">
              <span class="student-name-att">${student.name}</span>
              <span class="student-roll-att">${student.rollNumber}</span>
            </div>
            <div class="attendance-buttons">
              <button class="att-btn present-btn active" onclick="markStatus(${student.id}, 'present', this)">
                ✓ Present
              </button>
              <button class="att-btn absent-btn" onclick="markStatus(${student.id}, 'absent', this)">
                ✗ Absent
              </button>
            </div>
          </div>
        `).join('')}
      </div>
      <button class="btn-primary" style="margin-top: 20px;" onclick="submitAttendance(${classId})">Submit Attendance</button>
    </div>
  `;
}

function markStatus(studentId, status, button) {
  const row = button.closest('.attendance-row');
  const buttons = row.querySelectorAll('.att-btn');
  
  buttons.forEach(btn => btn.classList.remove('active'));
  button.classList.add('active');
  
  row.dataset.studentId = studentId;
  row.dataset.status = status;
}

async function submitAttendance(classId) {
  const rows = document.querySelectorAll('.attendance-row');
  const attendanceRecords = Array.from(rows).map(row => ({
    studentId: parseInt(row.dataset.studentId || row.querySelector('.att-btn.active').closest('.attendance-row').dataset.studentId),
    present: !row.querySelector('.absent-btn').classList.contains('active')
  }));
  
  try {
    const res = await fetch(`${API_BASE}/teacher/attendance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        classId,
        date: new Date().toISOString().split('T')[0],
        attendanceRecords
      })
    });
    
    if (res.ok) {
      alert('Attendance marked successfully!');
      document.getElementById('attendanceContainer').innerHTML = '';
      document.getElementById('attendanceClassSelect').value = '';
    }
  } catch (error) {
    console.error('Error submitting attendance:', error);
    alert('Failed to mark attendance');
  }
}

// Notes Management
async function loadTeacherNotes() {
  try {
    const res = await fetch(`${API_BASE}/teacher/notes?teacherId=${user.id}`);
    const data = await res.json();
    
    const container = document.getElementById('teacherNotesList');
    if (data.notes.length === 0) {
      container.innerHTML = '<p class="empty-state">No notes uploaded yet.</p>';
      return;
    }
    
    container.innerHTML = data.notes.map(note => `
      <div class="note-item">
        <h4>${note.title}</h4>
        <p>${note.subject}</p>
        <p class="note-desc">${note.description || ''}</p>
        ${note.fileName ? `<p class="file-info">📎 ${note.fileName}</p>` : ''}
        <span class="note-date">${note.date}</span>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading notes:', error);
  }
}

function showAddNoteModalTeacher() {
  loadNoteClassSelect();
  document.getElementById('addNoteModalTeacher').style.display = 'block';
}

function closeAddNoteModalTeacher() {
  document.getElementById('addNoteModalTeacher').style.display = 'none';
  document.getElementById('addNoteFormTeacher').reset();
}

function loadNoteClassSelect() {
  const select = document.getElementById('noteClassSelect');
  select.innerHTML = '<option value="">Select a class</option>' +
    teacherClasses.map(cls => `<option value="${cls.id}">${cls.name}</option>`).join('');
}

async function handleAddNote(e) {
  e.preventDefault();
  
  const formData = new FormData();
  formData.append('teacherId', user.id);
  formData.append('classId', document.getElementById('noteClassSelect').value);
  formData.append('title', document.getElementById('noteTitle').value);
  formData.append('description', document.getElementById('noteDescription').value);
  
  const fileInput = document.getElementById('noteFile');
  if (fileInput.files[0]) {
    formData.append('file', fileInput.files[0]);
  }
  
  try {
    const res = await fetch(`${API_BASE}/teacher/notes`, {
      method: 'POST',
      body: formData
    });
    
    if (res.ok) {
      closeAddNoteModalTeacher();
      loadTeacherNotes();
      alert('Note uploaded successfully!');
    }
  } catch (error) {
    console.error('Error uploading note:', error);
    alert('Failed to upload note');
  }
}

// Marks Management
async function loadTeacherMarks() {
  try {
    const res = await fetch(`${API_BASE}/teacher/marks?teacherId=${user.id}`);
    const data = await res.json();
    
    const container = document.getElementById('teacherMarksList');
    if (data.marks.length === 0) {
      container.innerHTML = '<p class="empty-state">No marks added yet.</p>';
      return;
    }
    
    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Subject</th>
            <th>Exam</th>
            <th>Student</th>
            <th>Marks</th>
            <th>Grade</th>
          </tr>
        </thead>
        <tbody>
          ${data.marks.map(mark => {
            const student = teacherStudents.find(s => s.id === mark.studentId);
            return `
              <tr>
                <td>${mark.subject}</td>
                <td>${mark.exam}</td>
                <td>${student ? student.name : 'Unknown'}</td>
                <td>${mark.obtained}/${mark.maxMarks}</td>
                <td><span class="grade-badge grade-${mark.grade.replace('+', 'plus')}">${mark.grade}</span></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  } catch (error) {
    console.error('Error loading marks:', error);
  }
}

function showAddMarksModal() {
  loadMarksClassSelect();
  document.getElementById('addMarksModal').style.display = 'block';
}

function closeAddMarksModal() {
  document.getElementById('addMarksModal').style.display = 'none';
  document.getElementById('addMarksForm').reset();
  document.getElementById('studentMarksContainer').innerHTML = '';
}

function loadMarksClassSelect() {
  const select = document.getElementById('marksClassSelect');
  select.innerHTML = '<option value="">Select a class</option>' +
    teacherClasses.map(cls => `<option value="${cls.id}">${cls.name}</option>`).join('');
}

function loadStudentsForMarks() {
  const classId = parseInt(document.getElementById('marksClassSelect').value);
  if (!classId) {
    document.getElementById('studentMarksContainer').innerHTML = '';
    return;
  }
  
  const studentsInClass = teacherStudents.filter(s => s.classes.includes(classId));
  
  const container = document.getElementById('studentMarksContainer');
  container.innerHTML = `
    <div class="form-group">
      <label>Enter marks for each student:</label>
      ${studentsInClass.map(student => `
        <div class="marks-input-row">
          <span>${student.name}</span>
          <input type="number" class="marks-input" data-student-id="${student.id}" 
                 min="0" placeholder="Obtained marks" required />
        </div>
      `).join('')}
    </div>
  `;
}

async function handleAddMarks(e) {
  e.preventDefault();
  
  const classId = parseInt(document.getElementById('marksClassSelect').value);
  const examName = document.getElementById('examName').value;
  const maxMarks = document.getElementById('maxMarks').value;
  
  const marksInputs = document.querySelectorAll('.marks-input');
  const studentMarks = Array.from(marksInputs).map(input => ({
    studentId: parseInt(input.dataset.studentId),
    obtained: input.value
  }));
  
  try {
    const res = await fetch(`${API_BASE}/teacher/marks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        classId,
        examName,
        maxMarks,
        studentMarks
      })
    });
    
    if (res.ok) {
      closeAddMarksModal();
      loadTeacherMarks();
      alert('Marks added successfully!');
    }
  } catch (error) {
    console.error('Error adding marks:', error);
    alert('Failed to add marks');
  }
}

// Close modals on outside click
window.onclick = function(event) {
  if (event.target.classList.contains('modal')) {
    event.target.style.display = 'none';
  }
}

// Exams Management
let questionCount = 0;
let currentExamId = null;
let currentSubmissionId = null;

async function loadExams() {
  try {
    const res = await fetch(`${API_BASE}/teacher/exams?teacherId=${user.id}`);
    const data = await res.json();
    
    const container = document.getElementById('examsList');
    if (data.exams.length === 0) {
      container.innerHTML = '<p class="empty-state">No exams created yet.</p>';
    } else {
      container.innerHTML = data.exams.map(exam => `
        <div class="exam-item">
          <h4>${exam.title}</h4>
          <p>${exam.className}</p>
          <p class="exam-info">${exam.questions.length} questions • ${exam.totalMarks} marks • ${exam.duration} mins</p>
          <button class="btn-secondary btn-sm" onclick="viewSubmissions(${exam.id}, '${exam.title}')">View Submissions</button>
        </div>
      `).join('');
    }
    
    loadRecentSubmissions();
  } catch (error) {
    console.error('Error loading exams:', error);
  }
}

async function loadRecentSubmissions() {
  try {
    const res = await fetch(`${API_BASE}/teacher/exams?teacherId=${user.id}`);
    const data = await res.json();
    
    let allSubmissions = [];
    for (const exam of data.exams) {
      const subRes = await fetch(`${API_BASE}/teacher/exams/${exam.id}/submissions`);
      const subData = await subRes.json();
      allSubmissions = allSubmissions.concat(subData.submissions.map(s => ({
        ...s,
        examTitle: exam.title
      })));
    }
    
    allSubmissions.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    
    const container = document.getElementById('recentSubmissions');
    if (allSubmissions.length === 0) {
      container.innerHTML = '<p class="empty-state">No submissions yet.</p>';
    } else {
      container.innerHTML = allSubmissions.slice(0, 5).map(sub => `
        <div class="submission-item">
          <p><strong>${sub.studentName}</strong></p>
          <p class="sub-info">${sub.examTitle}</p>
          <p class="sub-status ${sub.graded ? 'graded' : 'pending'}">${sub.graded ? `✓ Graded: ${sub.totalObtained}/${sub.totalMarks}` : '⏳ Pending'}</p>
          ${!sub.graded ? `<button class="btn-secondary btn-sm" onclick="gradeSubmission(${sub.id})">Grade Now</button>` : ''}
        </div>
      `).join('');
    }
  } catch (error) {
    console.error('Error loading submissions:', error);
  }
}

function showCreateExamModal() {
  questionCount = 0;
  document.getElementById('questionsContainer').innerHTML = '';
  loadExamClassSelect();
  addQuestion();
  document.getElementById('createExamModal').style.display = 'block';
}

function closeCreateExamModal() {
  document.getElementById('createExamModal').style.display = 'none';
  document.getElementById('createExamForm').reset();
}

function loadExamClassSelect() {
  const select = document.getElementById('examClassSelect');
  select.innerHTML = '<option value="">Select a class</option>' +
    teacherClasses.map(cls => `<option value="${cls.id}">${cls.name}</option>`).join('');
}

function addQuestion() {
  questionCount++;
  const container = document.getElementById('questionsContainer');
  const questionDiv = document.createElement('div');
  questionDiv.className = 'question-box';
  questionDiv.innerHTML = `
    <div class="question-header">
      <span>Question ${questionCount}</span>
      <button type="button" class="btn-danger btn-sm" onclick="removeQuestion(this)">Remove</button>
    </div>
    <div class="form-group">
      <label>Question Text</label>
      <textarea class="question-text" required rows="2"></textarea>
    </div>
    <div class="form-group">
      <label>Marks</label>
      <input type="number" class="question-marks" min="1" value="5" required />
    </div>
  `;
  container.appendChild(questionDiv);
}

function removeQuestion(btn) {
  btn.closest('.question-box').remove();
  updateQuestionNumbers();
}

function updateQuestionNumbers() {
  const questions = document.querySelectorAll('.question-box');
  questions.forEach((q, idx) => {
    q.querySelector('.question-header span').textContent = `Question ${idx + 1}`;
  });
  questionCount = questions.length;
}

async function handleCreateExam(e) {
  e.preventDefault();
  
  const questionBoxes = document.querySelectorAll('.question-box');
  const questions = Array.from(questionBoxes).map(box => ({
    question: box.querySelector('.question-text').value,
    marks: box.querySelector('.question-marks').value
  }));
  
  const examData = {
    teacherId: user.id,
    classId: document.getElementById('examClassSelect').value,
    title: document.getElementById('examTitle').value,
    duration: document.getElementById('examDuration').value,
    questions
  };
  
  try {
    const res = await fetch(`${API_BASE}/teacher/exams`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(examData)
    });
    
    if (res.ok) {
      closeCreateExamModal();
      loadExams();
      alert('Exam created successfully!');
    }
  } catch (error) {
    console.error('Error creating exam:', error);
    alert('Failed to create exam');
  }
}

async function viewSubmissions(examId, examTitle) {
  currentExamId = examId;
  
  try {
    const res = await fetch(`${API_BASE}/teacher/exams/${examId}/submissions`);
    const data = await res.json();
    
    document.getElementById('submissionsTitle').textContent = `Submissions - ${examTitle}`;
    
    const container = document.getElementById('submissionsList');
    if (data.submissions.length === 0) {
      container.innerHTML = '<p class="empty-state">No submissions yet.</p>';
    } else {
      container.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Score</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${data.submissions.map(sub => `
              <tr>
                <td>${sub.studentName}</td>
                <td>${new Date(sub.submittedAt).toLocaleString()}</td>
                <td><span class="status-badge status-${sub.graded ? 'good' : 'average'}">${sub.graded ? 'Graded' : 'Pending'}</span></td>
                <td>${sub.graded ? `${sub.totalObtained}/${sub.totalMarks}` : '-'}</td>
                <td>
                  <button class="btn-secondary btn-sm" onclick="gradeSubmission(${sub.id})">${sub.graded ? 'View' : 'Grade'}</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
    
    document.getElementById('viewSubmissionsModal').style.display = 'block';
  } catch (error) {
    console.error('Error loading submissions:', error);
  }
}

function closeViewSubmissionsModal() {
  document.getElementById('viewSubmissionsModal').style.display = 'none';
}

async function gradeSubmission(submissionId) {
  currentSubmissionId = submissionId;
  closeViewSubmissionsModal();
  
  try {
    // Get submission details
    const examRes = await fetch(`${API_BASE}/teacher/exams?teacherId=${user.id}`);
    const examData = await examRes.json();
    
    let submission = null;
    let exam = null;
    
    for (const e of examData.exams) {
      const subRes = await fetch(`${API_BASE}/teacher/exams/${e.id}/submissions`);
      const subData = await subRes.json();
      submission = subData.submissions.find(s => s.id === submissionId);
      if (submission) {
        exam = e;
        break;
      }
    }
    
    if (!submission || !exam) {
      alert('Submission not found');
      return;
    }
    
    const content = document.getElementById('gradeContent');
    content.innerHTML = `
      <div class="grade-header">
        <h3>${exam.title}</h3>
        <p>Student: ${submission.studentName}</p>
        <p>Submitted: ${new Date(submission.submittedAt).toLocaleString()}</p>
      </div>
      ${exam.questions.map((q, idx) => {
        const answer = submission.answers[idx];
        return `
          <div class="grade-question">
            <div class="grade-q-header">
              <strong>Q${idx + 1}. ${q.question}</strong>
              <span class="q-marks">(${q.marks} marks)</span>
            </div>
            <div class="student-answer">
              <p><strong>Answer:</strong></p>
              <p>${answer?.answer || 'No answer'}</p>
            </div>
            <div class="marks-award">
              <label>Marks Obtained:</label>
              <input type="number" class="grade-input" data-question-id="${q.id}" 
                     min="0" max="${q.marks}" value="${answer?.marksObtained || 0}" 
                     ${submission.graded ? 'readonly' : ''} />
              <span>/ ${q.marks}</span>
            </div>
          </div>
        `;
      }).join('')}
      ${submission.graded ? `<div class="grade-total">Total: ${submission.totalObtained}/${submission.totalMarks}</div>` : ''}
    `;
    
    document.getElementById('gradeSubmissionModal').style.display = 'block';
  } catch (error) {
    console.error('Error loading submission:', error);
  }
}

function closeGradeSubmissionModal() {
  document.getElementById('gradeSubmissionModal').style.display = 'none';
}

async function submitGrades() {
  const gradeInputs = document.querySelectorAll('.grade-input');
  const grades = Array.from(gradeInputs).map(input => ({
    questionId: parseInt(input.dataset.questionId),
    marksObtained: parseInt(input.value)
  }));
  
  try {
    const res = await fetch(`${API_BASE}/teacher/exams/grade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionId: currentSubmissionId,
        grades
      })
    });
    
    if (res.ok) {
      closeGradeSubmissionModal();
      loadExams();
      alert('Grades submitted successfully!');
    }
  } catch (error) {
    console.error('Error submitting grades:', error);
    alert('Failed to submit grades');
  }
}

// Initial load
loadClasses();
