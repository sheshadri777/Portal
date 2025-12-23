const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const app = express();
const PORT = 5000;

// Create uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Database file path
const dbPath = path.join(__dirname, 'database.json');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadDir));

// Database simulation - In production, use MongoDB/PostgreSQL
const database = {
  users: [
    { id: 1, username: 'admin', password: 'admin123', name: 'Prof. Smith', role: 'teacher' }
  ],
  classes: [],
  students: [],
  notes: [],
  marks: [],
  attendance: [],
  exams: [],
  examSubmissions: []
};

let nextUserId = 2;
let nextClassId = 1;
let nextStudentId = 1;
let nextNoteId = 1;
let nextMarkId = 1;
let nextAttendanceId = 1;
let nextExamId = 1;
let nextSubmissionId = 1;

// Save database to file
function saveDatabase() {
  try {
    const data = {
      database,
      counters: {
        nextUserId,
        nextClassId,
        nextStudentId,
        nextNoteId,
        nextMarkId,
        nextAttendanceId,
        nextExamId,
        nextSubmissionId
      }
    };
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error saving database:', error);
  }
}

// Load database from file
function loadDatabase() {
  try {
    if (fs.existsSync(dbPath)) {
      const data = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
      
      // Restore database
      Object.assign(database, data.database);
      
      // Restore counters
      if (data.counters) {
        nextUserId = data.counters.nextUserId || 2;
        nextClassId = data.counters.nextClassId || 1;
        nextStudentId = data.counters.nextStudentId || 1;
        nextNoteId = data.counters.nextNoteId || 1;
        nextMarkId = data.counters.nextMarkId || 1;
        nextAttendanceId = data.counters.nextAttendanceId || 1;
        nextExamId = data.counters.nextExamId || 1;
        nextSubmissionId = data.counters.nextSubmissionId || 1;
      }
      
      console.log('✅ Database loaded from file');
    }
  } catch (error) {
    console.error('Error loading database:', error);
  }
}

// Load database on startup
loadDatabase();

// Helper functions
function getGrade(percentage) {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  return 'F';
}

function getAttendanceStatus(percentage) {
  if (percentage >= 90) return 'Excellent';
  if (percentage >= 75) return 'Good';
  if (percentage >= 60) return 'Average';
  return 'Poor';
}

function findUser(username, password, role) {
  return database.users.find(u => 
    u.username === username && 
    u.password === password && 
    u.role === role
  );
}

function getStudentData(studentId) {
  const student = database.students.find(s => s.id === studentId);
  if (!student) return null;

  const studentNotes = database.notes.filter(n => 
    student.classes.includes(n.classId)
  );

  const studentMarks = database.marks.filter(m => m.studentId === studentId);

  const studentAttendance = database.attendance.filter(a => a.studentId === studentId);

  return {
    student,
    notes: studentNotes,
    marks: studentMarks,
    attendance: studentAttendance
  };
}

// API Routes

// Login endpoint
app.post('/api/login', (req, res) => {
  const { username, password, role } = req.body;
  
  const user = findUser(username, password, role);
  
  if (user) {
    res.json({
      success: true,
      token: 'demo-token-' + user.id,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        rollNumber: user.rollNumber
      }
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid credentials'
    });
  }
});

// Registration endpoint
app.post('/api/register', (req, res) => {
  const { username, password, name, role } = req.body;
  
  // Validate input
  if (!username || !password || !name || !role) {
    return res.status(400).json({ success: false, message: 'All fields are required' });
  }
  
  if (role !== 'teacher' && role !== 'student') {
    return res.status(400).json({ success: false, message: 'Invalid role' });
  }
  
  // Check if username already exists
  const existingUser = database.users.find(u => u.username === username);
  if (existingUser) {
    return res.status(400).json({ success: false, message: 'Username already exists' });
  }
  
  // Create new user
  const newUser = {
    id: nextUserId++,
    username,
    password,
    name,
    role
  };
  
  database.users.push(newUser);
  
  // If student, also create student record
  if (role === 'student') {
    const newStudent = {
      id: nextStudentId++,
      userId: newUser.id,
      name: name,
      classes: []
    };
    database.students.push(newStudent);
  }
  
  saveDatabase();
  res.status(201).json({ 
    success: true, 
    message: 'Account created successfully',
    user: { id: newUser.id, username: newUser.username, name: newUser.name, role: newUser.role } 
  });
});

// Teacher Routes

// Get teacher's classes
app.get('/api/teacher/classes', (req, res) => {
  const teacherId = parseInt(req.query.teacherId);
  const classes = database.classes.filter(c => c.teacherId === teacherId);
  res.json({ classes });
});

// Add new class
app.post('/api/teacher/classes', (req, res) => {
  const { teacherId, name, code, semester } = req.body;
  const newClass = {
    id: nextClassId++,
    teacherId,
    name,
    code,
    semester,
    createdAt: new Date().toISOString()
  };
  database.classes.push(newClass);
  saveDatabase();
  res.status(201).json(newClass);
});

// Get students by teacher
app.get('/api/teacher/students', (req, res) => {
  const teacherId = parseInt(req.query.teacherId);
  const teacherClasses = database.classes.filter(c => c.teacherId === teacherId).map(c => c.id);
  const students = database.students.filter(s => 
    s.classes.some(classId => teacherClasses.includes(classId))
  );
  res.json({ students });
});

// Get all registered students (for adding to class)
app.get('/api/teacher/available-students', (req, res) => {
  const students = database.students.map(s => {
    const user = database.users.find(u => u.id === s.userId);
    return {
      id: s.id,
      userId: s.userId,
      name: s.name,
      username: user?.username,
      classes: s.classes
    };
  });
  res.json({ students });
});

// Add existing student to class
app.post('/api/teacher/students', (req, res) => {
  const { studentId, classId } = req.body;
  
  const student = database.students.find(s => s.id === studentId);
  
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  
  // Check if student is already in this class
  if (student.classes.includes(classId)) {
    return res.status(400).json({ success: false, message: 'Student already in this class' });
  }
  
  // Add class to student's classes
  student.classes.push(classId);
  saveDatabase();
  
  res.status(201).json({
    success: true,
    message: 'Student added to class successfully',
    student
  });
});

// Mark attendance
app.post('/api/teacher/attendance', (req, res) => {
  const { classId, date, attendanceRecords } = req.body;
  
  const className = database.classes.find(c => c.id === classId)?.name || 'Unknown';
  
  attendanceRecords.forEach(record => {
    const existing = database.attendance.find(a => 
      a.studentId === record.studentId && 
      a.classId === classId
    );
    
    if (existing) {
      existing.totalClasses += 1;
      if (record.present) existing.attended += 1;
      existing.percentage = ((existing.attended / existing.totalClasses) * 100);
      existing.status = getAttendanceStatus(existing.percentage);
    } else {
      database.attendance.push({
        id: nextAttendanceId++,
        studentId: record.studentId,
        classId,
        subject: className,
        totalClasses: 1,
        attended: record.present ? 1 : 0,
        percentage: record.present ? 100 : 0,
        status: record.present ? 'Excellent' : 'Poor'
      });
    }
  });
  
  saveDatabase();
  res.json({ success: true, message: 'Attendance marked successfully' });
});

// Add note
app.post('/api/teacher/notes', upload.single('file'), (req, res) => {
  const { teacherId, classId, title, description } = req.body;
  const teacher = database.users.find(u => u.id === parseInt(teacherId));
  const classInfo = database.classes.find(c => c.id === parseInt(classId));
  
  const newNote = {
    id: nextNoteId++,
    title,
    subject: classInfo?.name || 'Unknown',
    classId: parseInt(classId),
    description,
    author: teacher?.name || 'Teacher',
    date: new Date().toISOString().split('T')[0],
    fileUrl: req.file ? `/uploads/${req.file.filename}` : '#',
    fileName: req.file ? req.file.originalname : null
  };
  
  database.notes.push(newNote);
  saveDatabase();
  res.status(201).json(newNote);
});

// Get teacher's notes
app.get('/api/teacher/notes', (req, res) => {
  const teacherId = parseInt(req.query.teacherId);
  const teacherClasses = database.classes.filter(c => c.teacherId === teacherId).map(c => c.id);
  const notes = database.notes.filter(n => teacherClasses.includes(n.classId));
  res.json({ notes });
});

// Add marks
app.post('/api/teacher/marks', (req, res) => {
  const { classId, examName, maxMarks, studentMarks } = req.body;
  const classInfo = database.classes.find(c => c.id === classId);
  
  studentMarks.forEach(sm => {
    const percentage = (sm.obtained / maxMarks) * 100;
    const newMark = {
      id: nextMarkId++,
      studentId: sm.studentId,
      classId,
      subject: classInfo?.name || 'Unknown',
      exam: examName,
      maxMarks: parseInt(maxMarks),
      obtained: parseInt(sm.obtained),
      percentage: parseFloat(percentage.toFixed(2)),
      grade: getGrade(percentage)
    };
    database.marks.push(newMark);
  });
  
  saveDatabase();
  res.json({ success: true, message: 'Marks added successfully' });
});

// Get teacher's marks entries
app.get('/api/teacher/marks', (req, res) => {
  const teacherId = parseInt(req.query.teacherId);
  const teacherClasses = database.classes.filter(c => c.teacherId === teacherId).map(c => c.id);
  const marks = database.marks.filter(m => teacherClasses.includes(m.classId));
  res.json({ marks });
});

// Student Routes (existing with modifications)

// Dashboard endpoint
app.get('/api/dashboard', (req, res) => {
  const studentId = parseInt(req.query.studentId);
  
  if (!studentId) {
    return res.status(400).json({ error: 'Student ID required' });
  }
  
  const data = getStudentData(studentId);
  if (!data) {
    return res.status(404).json({ error: 'Student not found' });
  }
  
  const totalNotes = data.notes.length;
  
  const totalMarks = data.marks.reduce((sum, mark) => sum + mark.percentage, 0);
  const averageMarks = data.marks.length > 0 ? (totalMarks / data.marks.length).toFixed(1) : 0;
  
  const totalAttendance = data.attendance.reduce((sum, att) => sum + att.percentage, 0);
  const overallAttendance = data.attendance.length > 0 ? (totalAttendance / data.attendance.length).toFixed(1) : 0;
  
  // Calculate pending exams (exams in student's classes that haven't been submitted)
  const studentExams = database.exams.filter(exam => 
    data.student.classes.includes(exam.classId)
  );
  const submittedExamIds = database.examSubmissions
    .filter(sub => sub.studentId === studentId)
    .map(sub => sub.examId);
  const pendingExams = studentExams.filter(exam => 
    !submittedExamIds.includes(exam.id)
  ).length;
  
  const recentNotes = data.notes.slice(0, 3);
  
  // Get student's classes
  const studentClasses = database.classes.filter(c => 
    data.student.classes.includes(c.id)
  );
  
  res.json({
    totalNotes,
    averageMarks,
    attendance: overallAttendance,
    pendingExams,
    recentNotes,
    studentInfo: data.student,
    classes: studentClasses
  });
});

// Notes endpoint
app.get('/api/notes', (req, res) => {
  const studentId = parseInt(req.query.studentId);
  
  if (!studentId) {
    return res.status(400).json({ error: 'Student ID required' });
  }
  
  const data = getStudentData(studentId);
  if (!data) {
    return res.status(404).json({ error: 'Student not found' });
  }
  
  res.json({
    notes: data.notes,
    total: data.notes.length
  });
});

// Add new note endpoint (kept for compatibility)
app.post('/api/notes', (req, res) => {
  const newNote = {
    id: studentData.notes.length + 1,
    ...req.body,
    date: new Date().toISOString().split('T')[0]
  };
  studentData.notes.unshift(newNote);
  res.status(201).json(newNote);
});

// Marks endpoint
app.get('/api/marks', (req, res) => {
  const studentId = parseInt(req.query.studentId);
  
  if (!studentId) {
    return res.status(400).json({ error: 'Student ID required' });
  }
  
  const data = getStudentData(studentId);
  if (!data) {
    return res.status(404).json({ error: 'Student not found' });
  }
  
  const totalMarks = data.marks.reduce((sum, mark) => sum + mark.percentage, 0);
  const averagePercentage = data.marks.length > 0 ? (totalMarks / data.marks.length).toFixed(2) : 0;
  
  // Calculate subject-wise averages
  const subjectAverages = {};
  data.marks.forEach(mark => {
    if (!subjectAverages[mark.subject]) {
      subjectAverages[mark.subject] = { total: 0, count: 0 };
    }
    subjectAverages[mark.subject].total += mark.percentage;
    subjectAverages[mark.subject].count += 1;
  });
  
  const subjectWiseMarks = Object.keys(subjectAverages).map(subject => ({
    subject,
    average: (subjectAverages[subject].total / subjectAverages[subject].count).toFixed(2)
  }));
  
  res.json({
    marks: data.marks,
    averagePercentage,
    subjectWiseMarks,
    totalExams: data.marks.length
  });
});

// Attendance endpoint
app.get('/api/attendance', (req, res) => {
  const studentId = parseInt(req.query.studentId);
  
  if (!studentId) {
    return res.status(400).json({ error: 'Student ID required' });
  }
  
  const data = getStudentData(studentId);
  if (!data) {
    return res.status(404).json({ error: 'Student not found' });
  }
  
  const totalClasses = data.attendance.reduce((sum, att) => sum + att.totalClasses, 0);
  const totalAttended = data.attendance.reduce((sum, att) => sum + att.attended, 0);
  const overallPercentage = totalClasses > 0 ? ((totalAttended / totalClasses) * 100).toFixed(2) : 0;
  
  res.json({
    attendance: data.attendance,
    overallPercentage,
    totalClasses,
    totalAttended,
    totalAbsent: totalClasses - totalAttended
  });
});

// Student info endpoint
app.get('/api/student', (req, res) => {
  const studentId = parseInt(req.query.studentId);
  
  if (!studentId) {
    return res.status(400).json({ error: 'Student ID required' });
  }
  
  const student = database.students.find(s => s.id === studentId);
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }
  
  res.json(student);
});

// Get student by user ID
app.get('/api/student-by-user', (req, res) => {
  const userId = parseInt(req.query.userId);
  
  if (!userId) {
    return res.status(400).json({ error: 'User ID required' });
  }
  
  const student = database.students.find(s => s.userId === userId);
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }
  
  res.json({ student });
});

// Exam Management Routes

// Create exam
app.post('/api/teacher/exams', (req, res) => {
  const { teacherId, classId, title, duration, questions } = req.body;
  const classInfo = database.classes.find(c => c.id === parseInt(classId));
  
  const newExam = {
    id: nextExamId++,
    teacherId: parseInt(teacherId),
    classId: parseInt(classId),
    className: classInfo?.name || 'Unknown',
    title,
    duration: parseInt(duration),
    questions: questions.map((q, idx) => ({
      id: idx + 1,
      question: q.question,
      marks: parseInt(q.marks)
    })),
    totalMarks: questions.reduce((sum, q) => sum + parseInt(q.marks), 0),
    createdAt: new Date().toISOString()
  };
  
  database.exams.push(newExam);
  saveDatabase();
  res.status(201).json(newExam);
});

// Get teacher's exams
app.get('/api/teacher/exams', (req, res) => {
  const teacherId = parseInt(req.query.teacherId);
  const exams = database.exams.filter(e => e.teacherId === teacherId);
  res.json({ exams });
});

// Get student's exams
app.get('/api/student/exams', (req, res) => {
  const studentId = parseInt(req.query.studentId);
  const student = database.students.find(s => s.id === studentId);
  
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }
  
  const exams = database.exams.filter(e => student.classes.includes(e.classId));
  
  // Add submission status
  const examsWithStatus = exams.map(exam => {
    const submission = database.examSubmissions.find(s => 
      s.examId === exam.id && s.studentId === studentId
    );
    return {
      ...exam,
      submitted: !!submission,
      grade: submission?.totalObtained || null,
      submissionId: submission?.id || null
    };
  });
  
  res.json({ exams: examsWithStatus });
});

// Get specific exam details
app.get('/api/exams/:examId', (req, res) => {
  const examId = parseInt(req.params.examId);
  const exam = database.exams.find(e => e.id === examId);
  
  if (!exam) {
    return res.status(404).json({ error: 'Exam not found' });
  }
  
  res.json(exam);
});

// Submit exam
app.post('/api/student/exams/submit', (req, res) => {
  const { examId, studentId, answers } = req.body;
  
  const exam = database.exams.find(e => e.id === parseInt(examId));
  const student = database.students.find(s => s.id === parseInt(studentId));
  
  if (!exam || !student) {
    return res.status(404).json({ error: 'Exam or student not found' });
  }
  
  // Check if already submitted
  const existing = database.examSubmissions.find(s => 
    s.examId === parseInt(examId) && s.studentId === parseInt(studentId)
  );
  
  if (existing) {
    return res.status(400).json({ error: 'Exam already submitted' });
  }
  
  const submission = {
    id: nextSubmissionId++,
    examId: parseInt(examId),
    studentId: parseInt(studentId),
    studentName: student.name,
    answers: answers.map((a, idx) => ({
      questionId: idx + 1,
      answer: a.answer,
      marksObtained: null // To be graded by teacher
    })),
    totalObtained: null,
    totalMarks: exam.totalMarks,
    graded: false,
    submittedAt: new Date().toISOString()
  };
  
  database.examSubmissions.push(submission);
  saveDatabase();
  res.status(201).json(submission);
});

// Get exam submissions for teacher
app.get('/api/teacher/exams/:examId/submissions', (req, res) => {
  const examId = parseInt(req.params.examId);
  const submissions = database.examSubmissions.filter(s => s.examId === examId);
  res.json({ submissions });
});

// Grade exam submission
app.post('/api/teacher/exams/grade', (req, res) => {
  const { submissionId, grades } = req.body;
  
  const submission = database.examSubmissions.find(s => s.id === parseInt(submissionId));
  
  if (!submission) {
    return res.status(404).json({ error: 'Submission not found' });
  }
  
  // Update marks for each answer
  grades.forEach(grade => {
    const answer = submission.answers.find(a => a.questionId === grade.questionId);
    if (answer) {
      answer.marksObtained = parseInt(grade.marksObtained);
    }
  });
  
  // Calculate total
  submission.totalObtained = submission.answers.reduce((sum, a) => sum + (a.marksObtained || 0), 0);
  submission.graded = true;
  
  // Add to marks database
  const exam = database.exams.find(e => e.id === submission.examId);
  const percentage = (submission.totalObtained / submission.totalMarks) * 100;
  
  const newMark = {
    id: nextMarkId++,
    studentId: submission.studentId,
    classId: exam.classId,
    subject: exam.className,
    exam: exam.title,
    maxMarks: submission.totalMarks,
    obtained: submission.totalObtained,
    percentage: parseFloat(percentage.toFixed(2)),
    grade: getGrade(percentage)
  };
  
  database.marks.push(newMark);
  saveDatabase();
  
  res.json({ success: true, submission, mark: newMark });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 API endpoints available:`);
  console.log(`   - GET  /api/dashboard`);
  console.log(`   - GET  /api/notes`);
  console.log(`   - POST /api/notes`);
  console.log(`   - GET  /api/marks`);
  console.log(`   - GET  /api/attendance`);
  console.log(`   - GET  /api/student`);
});

module.exports = app;
