# Student Portal

A comprehensive student portal application with role-based authentication (Teacher & Student), featuring dashboard, notes management, marks tracking, and attendance monitoring.

## Features

### Teacher Features
- **Login System**: Secure authentication for teachers
- **Class Management**: Create and manage multiple classes/subjects
- **Student Management**: Add students to classes with auto-generated credentials
- **Mark Attendance**: Track student attendance for each class
- **Upload Notes**: Share study materials with students
- **Add Marks**: Record exam results for students

### Student Features
- **Login System**: Secure authentication with teacher-generated credentials
- **Dashboard**: Overview of all academic metrics
- **Notes Section**: View study materials sent by teachers
- **Marks Section**: Track exam results with performance analysis
- **Attendance Section**: Monitor attendance across all subjects

## Tech Stack

**Frontend:**
- HTML5
- CSS3 (Dark theme)
- Vanilla JavaScript

**Backend:**
- Node.js
- Express.js
- CORS enabled

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm

### Steps to Run

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Backend Server**
   ```bash
   npm start
   ```
   
   The server will run on `http://localhost:5000`
   
   For development with auto-reload:
   ```bash
   npm run dev
   ```

3. **Open the Application**
   
   Open `login.html` in your browser, or use a live server extension in VS Code.

## How to Use

### For Teachers

1. **Login** with credentials:
   - Username: `admin`
   - Password: `admin123`

2. **Add Classes**: Create subjects/classes you teach
3. **Add Students**: 
   - Enter student name and roll number
   - Select which classes they belong to
   - System generates username/password (student name in lowercase, no spaces)
   - Share credentials with students

4. **Mark Attendance**: Select class and mark students present/absent
5. **Upload Notes**: Share study materials with students in specific classes
6. **Add Marks**: Enter exam results for students

### For Students

1. **Login** with credentials provided by your teacher
   - Username: Your name (lowercase, no spaces)
   - Password: Same as username

2. **View Dashboard**: See your academic overview
3. **Access Notes**: View all materials shared by teachers
4. **Check Marks**: Track your exam performance
5. **Monitor Attendance**: Keep track of your attendance

## Project Structure

```
Portal/
├── login.html          # Login page for teachers and students
├── teacher.html        # Teacher dashboard
├── teacher.js          # Teacher portal logic
├── index.html          # Student portal
├── script.js           # Student portal logic
├── style.css           # Styling for all pages
├── server.js           # Backend Express server
├── package.json        # Dependencies and scripts
└── README.md           # This file
```

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/login` | User authentication |

### Teacher Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/teacher/classes` | Get teacher's classes |
| POST | `/api/teacher/classes` | Create new class |
| GET | `/api/teacher/students` | Get teacher's students |
| POST | `/api/teacher/students` | Add new student |
| POST | `/api/teacher/attendance` | Mark attendance |
| GET | `/api/teacher/notes` | Get teacher's notes |
| POST | `/api/teacher/notes` | Upload new note |
| GET | `/api/teacher/marks` | Get marks entries |
| POST | `/api/teacher/marks` | Add exam marks |

### Student Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard?studentId=X` | Get student dashboard |
| GET | `/api/notes?studentId=X` | Get student's notes |
| GET | `/api/marks?studentId=X` | Get student's marks |
| GET | `/api/attendance?studentId=X` | Get student's attendance |
| GET | `/api/student?studentId=X` | Get student info |

## Usage

### Teacher Workflow
1. Login → Add Classes → Add Students → Share student credentials
2. Mark attendance regularly for each class
3. Upload study notes for students to access
4. Record exam marks and results

### Student Workflow
1. Login with credentials from teacher
2. View dashboard for overview
3. Access notes shared by teachers
4. Check marks and attendance records

## Customization

### Default Teacher Account
Edit in [server.js](server.js):
```javascript
users: [
  { id: 1, username: 'admin', password: 'admin123', name: 'Prof. Smith', role: 'teacher' }
]
```

### Student Credentials
- Automatically generated when teacher adds student
- Format: Username = student name (lowercase, no spaces)
- Password = same as username
- Example: "John Doe" → username: `johndoe`, password: `johndoe`

### Changing Theme
Modify the color variables in [style.css](style.css):
- Background: `#0d1117`
- Cards: `#161b22`
- Primary color: `#4f46e5`

## Future Enhancements

- Database integration (MongoDB/PostgreSQL) instead of in-memory storage
- Password hashing and JWT tokens for security
- File upload for notes (PDF, images)
- Email notifications to students
- Assignment submission system
- Calendar integration for exam schedules
- Export functionality (PDF reports)
- Profile management for users
- Password reset functionality

## Security Note

**Important**: This is a demo application with basic authentication. For production use:
- Implement proper password hashing (bcrypt)
- Use JWT tokens or session management
- Add HTTPS
- Implement database with proper access controls
- Add input validation and sanitization
- Implement rate limiting

## License

ISC

---

**Note:** This is a demo application with in-memory data storage. Data will be lost when the server restarts. For production use, implement proper database integration and security measures.
