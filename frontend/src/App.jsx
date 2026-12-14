import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  GraduationCap,
  LayoutDashboard,
  Search,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  BookOpen,
  Menu,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import "./index.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8001";

const ALL_CLASSES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
const SUBJECT_OPTIONS = [
  "Mathematics",
  "Science",
  "Hindi",
  "English",
  "EVS",
  "Social Science",
  "Sanskrit",
  "Urdu",
];
const EXAM_OPTIONS = [
  "Unit Test 1",
  "Unit Test 2",
  "Unit Test 3",
  "Mid Term",
  "Final Exam",
];
const LEGACY_STORAGE_KEYS = {
  attendance: "student_management_attendance_records",
  marks: "student_management_marks_records",
  migrated: "student_management_records_migrated_to_api",
};
const defaultAttendanceForm = {
  studentClass: "1",
  studentId: "",
  rollNumber: "",
  section: "A",
  date: new Date().toISOString().slice(0, 10),
  status: "Present",
};

const defaultMarksForm = {
  studentClass: "1",
  section: "A",
  studentId: "",
  subject: "Mathematics",
  exam: "Unit Test 1",
  score: "",
  total: "100",
};

const emptyForm = {
  name: "",
  age: "",
  gender: "Male",
  student_class: "1",
  section: "A",
  roll_number: "",
  contact: "",
};

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data.detail === "string"
        ? data.detail
        : `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

function attendanceRecordFromApi(record) {
  return {
    id: record.id,
    studentId: String(record.student_id),
    studentName: record.student_name,
    studentClass: record.student_class,
    section: record.section,
    rollNumber: record.roll_number,
    studentAge: record.student_age,
    studentGender: record.student_gender,
    studentContact: record.student_contact,
    date: record.date,
    status: record.status,
  };
}

function marksRecordFromApi(record) {
  return {
    id: record.id,
    studentId: String(record.student_id),
    studentName: record.student_name,
    studentClass: record.student_class,
    section: record.section,
    rollNumber: record.roll_number,
    studentAge: record.student_age,
    studentGender: record.student_gender,
    studentContact: record.student_contact,
    subject: record.subject,
    exam: record.exam,
    score: record.score,
    total: record.total,
    percentage: record.percentage,
    grade: record.grade,
  };
}

function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="stat-card">
      <div className="stat-info">
        <span className="stat-title">{title}</span>
        <strong className="stat-value">{value}</strong>
        <span className="stat-subtitle">{subtitle}</span>
      </div>
      <div className="stat-icon">
        <Icon size={23} />
      </div>
    </div>
  );
}

function StudentForm({ initialData, onSave, onCancel, saving }) {
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    ...(initialData || {}),
    age: initialData?.age ?? "",
    roll_number: initialData?.roll_number ?? "",
    contact: String(initialData?.contact ?? ""),
  }));
  const [formError, setFormError] = useState("");

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => {
      const fieldValue = name === "contact"
        ? value.replace(/\D/g, "").slice(0, 10)
        : name === "name"
          ? value.replace(/[^\p{L}\s.'’-]/gu, "").slice(0, 100)
          : value;
      const updated = { ...current, [name]: fieldValue };
      if (name === "roll_number") {
        const roll = Number(value);
        if (roll >= 1 && roll <= 25) {
          updated.section = "A";
        } else if (roll >= 26 && roll <= 50) {
          updated.section = "B";
        }
      }
      return updated;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const age = Number(form.age);
    const rollNumber = Number(form.roll_number);

    if (!form.name.trim()) {
      setFormError("Please enter the student's name.");
      return;
    }
    if (!Number.isInteger(age) || age <= 0 || age > 120) {
      setFormError("Enter a valid age.");
      return;
    }
    if (!Number.isInteger(rollNumber) || rollNumber <= 0) {
      setFormError("Roll number must be a positive whole number.");
      return;
    }

    const contact = form.contact.trim();
    if (!contact) {
      setFormError("Mobile number is required.");
      return;
    }
    if (!/^\d{10}$/.test(contact)) {
      setFormError("Mobile number must be a valid 10-digit number.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      age,
      gender: form.gender,
      student_class: form.student_class.trim(),
      section: form.section.trim(),
      roll_number: rollNumber,
      contact: Number(contact),
    };

    try {
      await onSave(payload);
    } catch (error) {
      setFormError(error.message || "Could not save the student.");
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onCancel();
    }}>
      <section
        className="student-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-title"
      >
        <div className="modal-heading">
          <div>
            <h2 id="form-title">
              {initialData ? "Edit student" : "Add new student"}
            </h2>
            <p>Enter the student's information below.</p>
          </div>
          <button className="icon-button" onClick={onCancel} aria-label="Close form">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="form-field full-field">
              Student name *
              <input
                type="text"
                inputMode="text"
                name="name"
                value={form.name}
                onChange={updateField}
                maxLength={100}
                placeholder="Enter full name"
                required
              />
            </label>

            <label className="form-field">
              Age *
              <input
                type="number"
                name="age"
                value={form.age}
                onChange={updateField}
                min="1"
                max="120"
                required
              />
            </label>

            <label className="form-field">
              Gender *
              <select name="gender" value={form.gender} onChange={updateField}>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </label>

            <label className="form-field">
              Class *
              <select
                name="student_class"
                value={form.student_class}
                onChange={updateField}
                required
              >
                {ALL_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    Class {cls}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              Roll number *
              <input
                type="number"
                name="roll_number"
                value={form.roll_number}
                onChange={updateField}
                min="1"
                placeholder="e.g. 1 to 50"
                required
              />
            </label>

            <label className="form-field">
              Section *
              <input
                name="section"
                value={form.section}
                onChange={updateField}
                maxLength={10}
                required
              />
              <span style={{ color: "#64748b", fontSize: "0.75rem", marginTop: "4px", display: "block" }}>
                Auto rule: 1–25 = A, 26–50 = B
              </span>
            </label>

            <label className="form-field">
              Mobile number *
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{10}"
                name="contact"
                value={form.contact ?? ""}
                onChange={updateField}
                placeholder="Enter 10-digit mobile number"
                maxLength={10}
                required
              />
            </label>
          </div>

          {formError && (
            <div className="form-error" role="alert">
              <AlertCircle size={17} />
              {formError}
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="button button-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving ? "Saving..." : initialData ? "Save changes" : "Add student"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function App() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeView, setActiveView] = useState("dashboard");
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [marksRecords, setMarksRecords] = useState([]);
  const [attendanceForm, setAttendanceForm] = useState(defaultAttendanceForm);
  const [marksForm, setMarksForm] = useState(defaultMarksForm);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/students");
      setStudents(Array.isArray(data) ? data : data.students || []);
    } catch (err) {
      setError(
        `${err.message}. Check that FastAPI is running at ${API_URL}.`
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const loadSavedRecords = useCallback(async () => {
    try {
      if (localStorage.getItem(LEGACY_STORAGE_KEYS.migrated) !== "true") {
        const parseLegacyRecords = (key) => {
          try {
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : [];
          } catch {
            return [];
          }
        };
        const legacyAttendance = parseLegacyRecords(LEGACY_STORAGE_KEYS.attendance);
        const legacyMarks = parseLegacyRecords(LEGACY_STORAGE_KEYS.marks);

        for (const record of legacyAttendance) {
          const studentId = Number(record.studentId ?? record.student_id);
          if (!Number.isInteger(studentId) || !record.date || !record.status) continue;
          try {
            await apiRequest("/attendance", {
              method: "POST",
              body: JSON.stringify({
                student_id: studentId,
                date: record.date,
                status: record.status,
              }),
            });
          } catch (err) {
            if (![404, 409, 422].includes(err.status)) throw err;
          }
        }

        for (const record of legacyMarks) {
          const studentId = Number(record.studentId ?? record.student_id);
          if (!Number.isInteger(studentId) || !record.subject || !record.exam) continue;
          try {
            await apiRequest("/marks", {
              method: "POST",
              body: JSON.stringify({
                student_id: studentId,
                subject: record.subject,
                exam: record.exam,
                score: Number(record.score),
                total: Number(record.total),
              }),
            });
          } catch (err) {
            if (![404, 409, 422].includes(err.status)) throw err;
          }
        }

        localStorage.setItem(LEGACY_STORAGE_KEYS.migrated, "true");
      }

      const [attendance, marks] = await Promise.all([
        apiRequest("/attendance"),
        apiRequest("/marks"),
      ]);
      setAttendanceRecords(attendance.map(attendanceRecordFromApi));
      setMarksRecords(marks.map(marksRecordFromApi));
    } catch (err) {
      setError(`Could not load attendance/marks from PostgreSQL: ${err.message}`);
    }
  }, []);

  useEffect(() => {
    loadSavedRecords();
  }, [loadSavedRecords]);

  const classes = useMemo(() => {
    const fromStudents = students.map((s) => String(s.student_class));
    const combined = Array.from(new Set([...ALL_CLASSES, ...fromStudents]));
    combined.sort((a, b) => {
      const numA = Number(a);
      const numB = Number(b);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return a.localeCompare(b);
    });
    return ["All", ...combined];
  }, [students]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return students.filter((student) => {
      const matchesSearch = [
        student.name,
        student.roll_number,
        student.section,
        student.contact,
      ].some((value) => String(value ?? "").toLowerCase().includes(query));

      const matchesClass =
        classFilter === "All" ||
        String(student.student_class) === classFilter;

      return matchesSearch && matchesClass;
    });

    result.sort((a, b) => {
      const classA = parseInt(a.student_class, 10) || 0;
      const classB = parseInt(b.student_class, 10) || 0;
      if (classA !== classB) return classA - classB;

      const secA = String(a.section || "").toUpperCase();
      const secB = String(b.section || "").toUpperCase();
      if (secA !== secB) return secA.localeCompare(secB);

      const rollA = parseInt(a.roll_number, 10) || 0;
      const rollB = parseInt(b.roll_number, 10) || 0;
      return rollA - rollB;
    });

    return result;
  }, [students, search, classFilter]);

  const sectionChartData = useMemo(() => {
    const counts = {};

    students.forEach((student) => {
      const label = `Class ${student.student_class}`;
      counts[label] = (counts[label] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => {
        const numA = Number(a.name.replace("Class ", ""));
        const numB = Number(b.name.replace("Class ", ""));
        return (isNaN(numA) ? 0 : numA) - (isNaN(numB) ? 0 : numB);
      });
  }, [students]);

  const attendanceSummary = useMemo(() => {
    const summary = { Present: 0, Absent: 0, Late: 0, Excused: 0 };
    attendanceRecords.forEach((record) => {
      summary[record.status] = (summary[record.status] || 0) + 1;
    });
    return summary;
  }, [attendanceRecords]);

  const marksSummary = useMemo(() => {
    if (!marksRecords.length) return { total: 0, average: 0 };
    const total = marksRecords.reduce((sum, item) => sum + item.percentage, 0);
    return { total: marksRecords.length, average: total / marksRecords.length };
  }, [marksRecords]);

  const marksStudentOptions = useMemo(
    () =>
      students
        .filter(
          (student) =>
            String(student.student_class) === String(marksForm.studentClass) &&
            String(student.section) === String(marksForm.section || "A")
        )
        .map((student) => ({
          value: String(student.id),
          label: `${student.name} • Roll ${student.roll_number}`,
        })),
    [students, marksForm.studentClass, marksForm.section]
  );

  const attendanceStudentOptions = useMemo(
    () =>
      students
        .filter(
          (student) =>
            String(student.student_class) === String(attendanceForm.studentClass) &&
            String(student.section) === String(attendanceForm.section || "A")
        )
        .map((student) => ({
          value: String(student.id),
          label: `${student.name} • Roll ${student.roll_number}`,
        })),
    [students, attendanceForm.studentClass, attendanceForm.section]
  );

  async function saveStudent(payload) {
    setSaving(true);
    setNotice("");

    try {
      if (editingStudent) {
        await apiRequest(`/students/${editingStudent.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setNotice("Student updated successfully.");
      } else {
        await apiRequest("/students", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setNotice("Student added successfully.");
      }

      setShowForm(false);
      setEditingStudent(null);
      await loadStudents();
    } finally {
      setSaving(false);
    }
  }

  async function deleteStudent(student) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name}? This cannot be undone.`
    );

    if (!confirmed) return;

    setNotice("");
    setError("");

    try {
      await apiRequest(`/students/${student.id}`, { method: "DELETE" });
      setNotice(`${student.name} was deleted.`);
      await loadStudents();
    } catch (err) {
      setError(err.message);
    }
  }

  function openAddForm() {
    setEditingStudent(null);
    setShowForm(true);
  }

  function openEditForm(student) {
    setEditingStudent(student);
    setShowForm(true);
  }

  function handleAttendanceChange(event) {
    const { name, value } = event.target;
    setAttendanceForm((current) => {
      const updated = { ...current, [name]: value };

      if (name === "rollNumber") {
        const roll = Number(value);
        if (Number.isNaN(roll) || roll < 1 || roll > 50) {
          updated.section = "";
        } else if (roll >= 1 && roll <= 25) {
          updated.section = "A";
        } else if (roll >= 26 && roll <= 50) {
          updated.section = "B";
        }
      }

      if (name === "studentClass" || name === "section") {
        updated.studentId = "";
      }

      if (name === "studentId") {
        const selectedStudent = students.find((student) => String(student.id) === value);
        if (selectedStudent) {
          updated.rollNumber = String(selectedStudent.roll_number);
          updated.section = String(selectedStudent.section);
          updated.studentClass = String(selectedStudent.student_class);
        }
      }

      return updated;
    });
  }

  function handleMarksChange(event) {
    const { name, value } = event.target;

    if (name === "subject") {
      const sanitized = value.replace(/[^A-Za-z\s]/g, "").slice(0, 50);
      setMarksForm((current) => ({ ...current, [name]: sanitized }));
      return;
    }

    setMarksForm((current) => {
      const updated = { ...current, [name]: value };
      if (name === "studentClass" || name === "section") {
        updated.studentId = "";
      }
      return updated;
    });
  }

  async function addAttendanceRecord(event) {
    event.preventDefault();
    setError("");

    if (!attendanceForm.studentId) {
      setError("Select a student name before adding attendance.");
      return;
    }

    const rollNumber = Number(attendanceForm.rollNumber);
    if (!Number.isInteger(rollNumber) || rollNumber < 1 || rollNumber > 50) {
      setError("Roll number must be between 1 and 50.");
      return;
    }

    const selectedStudent = students.find(
      (student) => String(student.id) === attendanceForm.studentId
    );
    if (!selectedStudent || Number(selectedStudent.roll_number) !== rollNumber) {
      setError("The selected student's roll number does not match. Select the student again.");
      return;
    }

    try {
      const savedRecord = await apiRequest("/attendance", {
        method: "POST",
        body: JSON.stringify({
          student_id: Number(attendanceForm.studentId),
          date: attendanceForm.date,
          status: attendanceForm.status,
        }),
      });
      setAttendanceRecords((current) => [attendanceRecordFromApi(savedRecord), ...current]);
      setNotice("Attendance saved to PostgreSQL successfully.");
      setAttendanceForm({
        ...defaultAttendanceForm,
        studentClass: attendanceForm.studentClass,
        studentId: "",
        rollNumber: "",
        section: "A",
      });
    } catch (err) {
      setError(err.message);
    }
  }

  async function addMarksRecord(event) {
    event.preventDefault();
    setError("");

    if (!marksForm.studentId) {
      setError("Select a student before adding marks.");
      return;
    }

    const subject = marksForm.subject.trim();
    const exam = marksForm.exam.trim();
    if (!subject || !exam) {
      setError("Subject and exam name are required.");
      return;
    }

    const score = Number(marksForm.score);
    const total = Number(marksForm.total);

    if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0) {
      setError("Enter valid score and total marks.");
      return;
    }

    if (score > total) {
      setError("Score cannot be greater than total marks.");
      return;
    }

    try {
      const savedRecord = await apiRequest("/marks", {
        method: "POST",
        body: JSON.stringify({
          student_id: Number(marksForm.studentId),
          subject,
          exam,
          score,
          total,
        }),
      });
      setMarksRecords((current) => [marksRecordFromApi(savedRecord), ...current]);
      setNotice("Marks saved to PostgreSQL successfully.");
      setMarksForm({
        ...defaultMarksForm,
        studentClass: marksForm.studentClass,
        section: marksForm.section,
        studentId: "",
      });
    } catch (err) {
      setError(err.message);
    }
  }

  function renderDashboard() {
    return (
      <>
        <div className="welcome-row">
          <div>
            <h2>Welcome back!</h2>
            <p>Here is an overview of your student records.</p>
          </div>
          <button className="button button-primary" onClick={openAddForm}>
            <Plus size={18} /> Add student
          </button>
        </div>

        {notice && (
          <div className="notice success-notice">
            <CheckCircle2 size={18} /> {notice}
            <button className="notice-close" onClick={() => setNotice("")} aria-label="Dismiss">
              <X size={17} />
            </button>
          </div>
        )}

        {error && (
          <div className="notice error-notice">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button className="button button-secondary" onClick={loadStudents}>
              Retry
            </button>
          </div>
        )}

        <section className="stats-grid">
          <StatCard title="Total students" value={loading ? "…" : students.length} subtitle="Records in your database" icon={Users} />
          <StatCard title="Classes" value={loading ? "…" : new Set(students.map((s) => String(s.student_class))).size} subtitle="Classes represented" icon={GraduationCap} />
          <StatCard title="Male students" value={loading ? "…" : students.filter((s) => String(s.gender).toLowerCase() === "male").length} subtitle="Based on saved records" icon={Users} />
          <StatCard title="Female students" value={loading ? "…" : students.filter((s) => String(s.gender).toLowerCase() === "female").length} subtitle="Based on saved records" icon={Users} />
        </section>

        <section className="content-grid">
          <div className="panel chart-panel">
            <div className="panel-heading">
              <div>
                <h3>Students by class</h3>
                <p>Number of student records in each class</p>
              </div>
            </div>

            {sectionChartData.length === 0 ? (
              <div className="empty-chart">Add students to see the chart.</div>
            ) : (
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sectionChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8edf4" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="total" name="Students" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="panel quick-panel">
            <div className="panel-heading">
              <div>
                <h3>Quick actions</h3>
                <p>Manage your student records</p>
              </div>
            </div>
            <button className="quick-action" onClick={openAddForm}>
              <span className="quick-icon purple"><Plus size={20} /></span>
              <span><strong>Add a student</strong><small>Create a new student record</small></span>
            </button>
            <button className="quick-action" onClick={() => {
              document.getElementById("student-search")?.focus();
              document.getElementById("students-table")?.scrollIntoView({ behavior: "smooth" });
            }}>
              <span className="quick-icon blue"><Search size={20} /></span>
              <span><strong>Find a student</strong><small>Search saved student records</small></span>
            </button>
            <button className="quick-action" onClick={loadStudents}>
              <span className="quick-icon green"><RefreshCw size={20} /></span>
              <span><strong>Refresh records</strong><small>Reload data from FastAPI</small></span>
            </button>
          </div>
        </section>

        <section className="panel students-panel" id="students-table">
          <div className="panel-heading table-heading">
            <div>
              <h3>Student records</h3>
              <p>View and manage students saved in PostgreSQL</p>
            </div>
            <button className="button button-secondary refresh-button" onClick={loadStudents} disabled={loading}>
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          <div className="table-filters">
            <div className="search-box">
              <Search size={18} />
              <input
                id="student-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, roll number or contact..."
              />
            </div>
            <select value={classFilter} onChange={(event) => setClassFilter(event.target.value)} aria-label="Filter by class">
              {classes.map((className) => (
                <option key={className} value={className}>
                  {className === "All" ? "All classes" : `Class ${className}`}
                </option>
              ))}
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>S.NO</th>
                  <th>STUDENT ID</th>
                  <th>STUDENT</th>
                  <th>ROLL NO.</th>
                  <th>CLASS</th>
                  <th>SECTION</th>
                  <th>AGE</th>
                  <th>GENDER</th>
                  <th>CONTACT</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="10" className="table-message">Loading student records...</td></tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="table-message">
                      {error ? "Could not load records. Check the API connection." : "No students found. Add a student or change your search."}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student, index) => (
                    <tr key={student.id}>
                      <td><strong>{index + 1}</strong></td>
                      <td>{student.id}</td>
                      <td>
                        <div className="student-cell">
                          <div className="student-avatar">
                            {String(student.name || "?").charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <strong>{student.name}</strong>
                            <small>ID: {student.id}</small>
                          </div>
                        </div>
                      </td>
                      <td>{student.roll_number}</td>
                      <td>
                        <span className="class-badge">
                          {student.student_class}
                        </span>
                      </td>
                      <td>{student.section}</td>
                      <td>{student.age}</td>
                      <td>{student.gender}</td>
                      <td>{student.contact || "—"}</td>
                      <td>
                        <div className="row-actions">
                          <button className="action-button edit-action" title="Edit student" aria-label={`Edit ${student.name}`} onClick={() => openEditForm(student)}>
                            <Pencil size={16} />
                          </button>
                          <button className="action-button delete-action" title="Delete student" aria-label={`Delete ${student.name}`} onClick={() => deleteStudent(student)}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="table-footer">
            Showing {filteredStudents.length} of {students.length} students
          </div>
        </section>

        <footer className="page-footer">
          EduManage Student Management System · React + FastAPI + PostgreSQL
        </footer>
      </>
    );
  }

  function renderAttendanceView() {
    return (
      <div className="view-container">
        <div className="module-header">
          <div>
            <span className="breadcrumb">School / Attendance</span>
            <h1>Attendance</h1>
          </div>
          <button className="button button-secondary" onClick={() => setActiveView("dashboard")}>
            Back to dashboard
          </button>
        </div>

        {notice && (
          <div className="notice success-notice">
            <CheckCircle2 size={18} /> {notice}
            <button className="notice-close" onClick={() => setNotice("")} aria-label="Dismiss">
              <X size={17} />
            </button>
          </div>
        )}

        {error && (
          <div className="notice error-notice">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="module-grid">
          <section className="panel view-panel">
            <div className="panel-heading">
              <div>
                <h3>Add attendance</h3>
                <p>Mark daily attendance for students</p>
              </div>
            </div>

            <form className="module-form" onSubmit={addAttendanceRecord}>
              <label className="form-field">
                Class
                <select name="studentClass" value={attendanceForm.studentClass} onChange={handleAttendanceChange}>
                  {ALL_CLASSES.map((classNumber) => (
                    <option key={classNumber} value={classNumber}>Class {classNumber}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                Roll number
                <input
                  type="number"
                  name="rollNumber"
                  value={attendanceForm.rollNumber}
                  onChange={handleAttendanceChange}
                  min="1"
                  max="50"
                  placeholder="1-50"
                  required
                />
              </label>

              <label className="form-field">
                Section
                <select name="section" value={attendanceForm.section || "A"} onChange={handleAttendanceChange}>
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                </select>
              </label>

              <label className="form-field full-field">
                Name
                <select name="studentId" value={attendanceForm.studentId} onChange={handleAttendanceChange}>
                  <option value="">
                    {attendanceStudentOptions.length ? "Select student" : "No students in this class/section"}
                  </option>
                  {attendanceStudentOptions.map((student) => (
                    <option key={student.value} value={student.value}>{student.label}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                Date
                <input type="date" name="date" value={attendanceForm.date} onChange={handleAttendanceChange} />
              </label>

              <label className="form-field">
                Status
                <select name="status" value={attendanceForm.status} onChange={handleAttendanceChange}>
                  <option>Present</option>
                  <option>Absent</option>
                  <option>Late</option>
                  <option>Excused</option>
                </select>
              </label>

              <button type="submit" className="button button-primary">
                <CheckCircle2 size={17} /> Add attendance
              </button>
            </form>
          </section>

          <section className="panel view-panel summary-panel">
            <div className="panel-heading">
              <div>
                <h3>Attendance summary</h3>
                <p>Current month overview</p>
              </div>
            </div>

            <div className="mini-stat-grid">
              {Object.entries(attendanceSummary).map(([label, count]) => (
                <div key={label} className="mini-stat">
                  <strong>{count}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="panel students-panel">
          <div className="panel-heading table-heading">
            <div>
              <h3>Attendance records</h3>
              <p>Daily attendance log</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>STUDENT ID</th>
                  <th>STUDENT</th>
                  <th>CLASS</th>
                  <th>SECTION</th>
                  <th>ROLL NO</th>
                  <th>AGE</th>
                  <th>GENDER</th>
                  <th>CONTACT</th>
                  <th>DATE</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {attendanceRecords.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="table-message">No attendance yet. Add the first student entry.</td>
                  </tr>
                ) : (
                  attendanceRecords.map((record) => (
                    <tr key={record.id}>
                      <td>{record.studentId}</td>
                      <td>{record.studentName}</td>
                      <td>Class {record.studentClass || "-"}</td>
                      <td>{record.section || "-"}</td>
                      <td>{record.rollNumber || "-"}</td>
                      <td>{record.studentAge ?? "-"}</td>
                      <td>{record.studentGender || "-"}</td>
                      <td>{record.studentContact || "-"}</td>
                      <td>{record.date}</td>
                      <td><span className="status-pill status-pill--active">{record.status}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  function renderMarksView() {
    return (
      <div className="view-container">
        <div className="module-header">
          <div>
            <span className="breadcrumb">School / Marks & results</span>
            <h1>Marks & results</h1>
          </div>
          <button className="button button-secondary" onClick={() => setActiveView("dashboard")}>
            Back to dashboard
          </button>
        </div>

        {notice && (
          <div className="notice success-notice">
            <CheckCircle2 size={18} /> {notice}
            <button className="notice-close" onClick={() => setNotice("")} aria-label="Dismiss">
              <X size={17} />
            </button>
          </div>
        )}

        {error && (
          <div className="notice error-notice">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="module-grid">
          <section className="panel view-panel">
            <div className="panel-heading">
              <div>
                <h3>Add marks</h3>
                <p>Record subject results and performance</p>
              </div>
            </div>

            <form className="module-form" onSubmit={addMarksRecord}>
              <label className="form-field">
                Class
                <select name="studentClass" value={marksForm.studentClass} onChange={handleMarksChange}>
                  {ALL_CLASSES.map((classNumber) => (
                    <option key={classNumber} value={classNumber}>Class {classNumber}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                Section
                <select name="section" value={marksForm.section || "A"} onChange={handleMarksChange}>
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                </select>
              </label>

              <label className="form-field full-field">
                Student name
                <select name="studentId" value={marksForm.studentId} onChange={handleMarksChange}>
                  <option value="">
                    {marksStudentOptions.length ? "Select student" : "No students in this class/section"}
                  </option>
                  {marksStudentOptions.map((student) => (
                    <option key={student.value} value={student.value}>{student.label}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                Subject
                <select name="subject" value={marksForm.subject} onChange={handleMarksChange}>
                  {SUBJECT_OPTIONS.map((subject) => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                Exam
                <select name="exam" value={marksForm.exam} onChange={handleMarksChange}>
                  {EXAM_OPTIONS.map((exam) => (
                    <option key={exam} value={exam}>{exam}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                Score
                <input type="number" name="score" value={marksForm.score} onChange={handleMarksChange} min="0" step="0.1" required />
              </label>

              <label className="form-field">
                Total
                <input type="number" name="total" value={marksForm.total} onChange={handleMarksChange} min="1" step="0.1" required />
              </label>

              <button type="submit" className="button button-primary">
                <BookOpen size={17} /> Add marks
              </button>
            </form>
          </section>

          <section className="panel view-panel summary-panel">
            <div className="panel-heading">
              <div>
                <h3>Result overview</h3>
                <p>Average performance</p>
              </div>
            </div>

            <div className="mini-stat-grid">
              <div className="mini-stat">
                <strong>{marksSummary.total}</strong>
                <span>Entries</span>
              </div>
              <div className="mini-stat">
                <strong>{marksSummary.average ? `${marksSummary.average.toFixed(1)}%` : "0%"}</strong>
                <span>Average</span>
              </div>
            </div>
          </section>
        </div>

        <section className="panel students-panel">
          <div className="panel-heading table-heading">
            <div>
              <h3>Marks & results</h3>
              <p>Saved subject results</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>STUDENT ID</th>
                  <th>STUDENT</th>
                  <th>CLASS</th>
                  <th>SECTION</th>
                  <th>ROLL NO</th>
                  <th>AGE</th>
                  <th>GENDER</th>
                  <th>CONTACT</th>
                  <th>SUBJECT</th>
                  <th>EXAM</th>
                  <th>SCORE</th>
                  <th>PERCENTAGE</th>
                  <th>GRADE</th>
                </tr>
              </thead>
              <tbody>
                {marksRecords.length === 0 ? (
                  <tr>
                    <td colSpan="13" className="table-message">No marks recorded yet.</td>
                  </tr>
                ) : (
                  marksRecords.map((record) => (
                    <tr key={record.id}>
                      <td>{record.studentId}</td>
                      <td>{record.studentName}</td>
                      <td>Class {record.studentClass || "-"}</td>
                      <td>{record.section || "-"}</td>
                      <td>{record.rollNumber || "-"}</td>
                      <td>{record.studentAge ?? "-"}</td>
                      <td>{record.studentGender || "-"}</td>
                      <td>{record.studentContact || "-"}</td>
                      <td>{record.subject}</td>
                      <td>{record.exam}</td>
                      <td>{record.score}/{record.total}</td>
                      <td>{record.percentage.toFixed(1)}%</td>
                      <td><span className="grade-pill">{record.grade}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><GraduationCap size={25} /></div>
          <div>
            <strong>EduManage</strong>
            <span>School administration</span>
          </div>
        </div>

        <p className="nav-label">MAIN MENU</p>
        <button className={`nav-item ${activeView === "dashboard" ? "nav-active" : ""}`} onClick={() => { setActiveView("dashboard"); setSidebarOpen(false); }}>
          <LayoutDashboard size={19} /> Dashboard
        </button>
        <button className="nav-item" onClick={() => { setActiveView("dashboard"); setSidebarOpen(false); }}>
          <Users size={19} /> Students
        </button>
        <button className={`nav-item ${activeView === "attendance" ? "nav-active" : ""}`} onClick={() => { setActiveView("attendance"); setSidebarOpen(false); setNotice(""); setError(""); }}>
          <CheckCircle2 size={19} /> Attendance
        </button>
        <button className={`nav-item ${activeView === "marks" ? "nav-active" : ""}`} onClick={() => { setActiveView("marks"); setSidebarOpen(false); setNotice(""); setError(""); }}>
          <BookOpen size={19} /> Marks & results
        </button>

        <div className="sidebar-footer">
          <div className="connection-dot" />
          <div>
            <strong>Student database</strong>
            <span>Connected through API</span>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <div>
            <span className="breadcrumb">School / Overview</span>
            <h1>{activeView === "dashboard" ? "Dashboard" : activeView === "attendance" ? "Attendance" : "Marks & results"}</h1>
          </div>
          <div className="topbar-right">
            <div className="admin-avatar">A</div>
            <div className="admin-details">
              <strong>School Admin</strong>
              <span>Administrator</span>
            </div>
          </div>
        </header>

        <div className="page-content">
          {activeView === "dashboard" && renderDashboard()}
          {activeView === "attendance" && renderAttendanceView()}
          {activeView === "marks" && renderMarksView()}
        </div>
      </main>

      {showForm && (
        <StudentForm
          initialData={editingStudent}
          saving={saving}
          onCancel={() => {
            setShowForm(false);
            setEditingStudent(null);
          }}
          onSave={saveStudent}
        />
      )}
    </div>
  );
}
