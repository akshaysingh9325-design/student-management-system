from datetime import date

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from typing import Literal
from sqlalchemy.exc import IntegrityError
from sqlalchemy import Integer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Attendance, Mark, Student

app = FastAPI(title="Student Management System API")

# React frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def determine_section(roll_number: int, section: str | None = None) -> str:
    """Auto-assign section based on roll number:
    1 to 25  -> Section A
    26 to 50 -> Section B
    51+      -> Section C (or user-provided section)
    """
    if 1 <= roll_number <= 25:
        return "A"
    elif 26 <= roll_number <= 50:
        return "B"
    elif section and section.strip():
        return section.strip().upper()
    return "C"


def student_snapshot(student: Student) -> dict:
    return {
        "student_name": student.name,
        "student_class": student.student_class,
        "section": student.section,
        "roll_number": student.roll_number,
        "student_age": student.age,
        "student_gender": student.gender,
        "student_contact": student.contact,
    }


# Request model for creating a student
class StudentCreate(BaseModel):
    name: str = Field(strict=True, min_length=1, max_length=100)
    age: int = Field(gt=0, le=120)
    gender: str = Field(min_length=1, max_length=20)
    student_class: str = Field(default="1", pattern=r"^(?:[1-9]|10)$")
    section: str = Field(default="A", min_length=1, max_length=10)
    roll_number: int = Field(ge=1, le=50)
    contact: int = Field(strict=True, ge=1_000_000_000, le=9_999_999_999)

    @field_validator("name")
    @classmethod
    def validate_name_is_text(cls, value: str) -> str:
        value = value.strip()
        if not any(character.isalpha() for character in value) or any(
            not (character.isalpha() or character.isspace() or character in ".'’- ")
            for character in value
        ):
            raise ValueError("Name must contain letters only (spaces and name punctuation are allowed)")
        return value


# Request model for updating a student
class StudentUpdate(BaseModel):
    name: str = Field(strict=True, min_length=1, max_length=100)
    age: int = Field(gt=0, le=120)
    gender: str = Field(min_length=1, max_length=20)
    student_class: str = Field(default="1", pattern=r"^(?:[1-9]|10)$")
    section: str = Field(default="A", min_length=1, max_length=10)
    roll_number: int = Field(ge=1, le=50)
    contact: int = Field(strict=True, ge=1_000_000_000, le=9_999_999_999)

    @field_validator("name")
    @classmethod
    def validate_name_is_text(cls, value: str) -> str:
        value = value.strip()
        if not any(character.isalpha() for character in value) or any(
            not (character.isalpha() or character.isspace() or character in ".'’- ")
            for character in value
        ):
            raise ValueError("Name must contain letters only (spaces and name punctuation are allowed)")
        return value


class AttendanceCreate(BaseModel):
    student_id: int = Field(gt=0)
    date: date
    status: Literal["Present", "Absent", "Late", "Excused"]


class MarkCreate(BaseModel):
    student_id: int = Field(gt=0)
    subject: Literal[
        "Mathematics", "Science", "Hindi", "English", "EVS",
        "Social Science", "Sanskrit", "Urdu",
    ]
    exam: Literal["Unit Test 1", "Unit Test 2", "Unit Test 3", "Mid Term", "Final Exam"]
    score: float = Field(ge=0)
    total: float = Field(gt=0)


# CREATE: Add a student
@app.post("/students", status_code=201)
def create_student(
    student_data: StudentCreate,
    db: Session = Depends(get_db),
):
    # Determine section automatically based on roll number
    assigned_section = determine_section(student_data.roll_number, student_data.section)

    # Check for duplicate roll number in the SAME class
    existing_student = (
        db.query(Student)
        .filter(
            Student.student_class == student_data.student_class,
            Student.roll_number == student_data.roll_number,
        )
        .first()
    )

    if existing_student:
        raise HTTPException(
            status_code=409,
            detail=f"Roll number {student_data.roll_number} already exists in Class {student_data.student_class} (Section {existing_student.section})",
        )

    data = student_data.model_dump()
    data["section"] = assigned_section
    data["contact"] = str(data["contact"])
    student = Student(**data)
    db.add(student)
    db.commit()
    db.refresh(student)

    return {
        "message": f"Student created successfully in Class {student.student_class} Section {student.section}",
        "student": student,
    }


# READ: Get all students (optionally filtered by class)
@app.get("/students")
def get_students(
    student_class: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Student)
    if student_class and student_class != "All":
        query = query.filter(Student.student_class == student_class)

    students = query.order_by(
        Student.student_class.cast(Integer),
        Student.roll_number,
        Student.id,
    ).all()

    return {
        "total": len(students),
        "students": students,
    }


# READ: Get one student by ID
@app.get("/students/{student_id}")
def get_student(student_id: int, db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.id == student_id).first()

    if student is None:
        raise HTTPException(
            status_code=404,
            detail="Student not found",
        )

    return student


# UPDATE: Update a student
@app.put("/students/{student_id}")
def update_student(
    student_id: int,
    student_data: StudentUpdate,
    db: Session = Depends(get_db),
):
    student = db.query(Student).filter(Student.id == student_id).first()

    if student is None:
        raise HTTPException(
            status_code=404,
            detail="Student not found",
        )

    assigned_section = determine_section(student_data.roll_number, student_data.section)

    duplicate = (
        db.query(Student)
        .filter(
            Student.student_class == student_data.student_class,
            Student.roll_number == student_data.roll_number,
            Student.id != student_id,
        )
        .first()
    )

    if duplicate:
        raise HTTPException(
            status_code=409,
            detail=f"Roll number {student_data.roll_number} already belongs to another student in Class {student_data.student_class}",
        )

    data = student_data.model_dump()
    data["section"] = assigned_section
    data["contact"] = str(data["contact"])
    for field, value in data.items():
        setattr(student, field, value)

    snapshot = student_snapshot(student)
    for record in db.query(Attendance).filter(Attendance.student_id == student.id):
        for field, value in snapshot.items():
            setattr(record, field, value)
    for record in db.query(Mark).filter(Mark.student_id == student.id):
        for field, value in snapshot.items():
            setattr(record, field, value)

    db.commit()
    db.refresh(student)

    return {
        "message": "Student updated successfully",
        "student": student,
    }


# DELETE: Delete a student
@app.delete("/students/{student_id}")
def delete_student(student_id: int, db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.id == student_id).first()

    if student is None:
        raise HTTPException(
            status_code=404,
            detail="Student not found",
        )

    db.delete(student)
    db.commit()

    return {"message": "Student deleted successfully"}


def grade_from_percentage(percentage: float) -> str:
    if percentage >= 90:
        return "A+"
    if percentage >= 80:
        return "A"
    if percentage >= 70:
        return "B"
    if percentage >= 60:
        return "C"
    if percentage >= 50:
        return "D"
    return "F"


def attendance_to_dict(record: Attendance) -> dict:
    return {
        "id": record.id,
        "student_id": record.student_id,
        "student_name": record.student_name,
        "student_class": record.student_class,
        "section": record.section,
        "roll_number": record.roll_number,
        "student_age": record.student_age,
        "student_gender": record.student_gender,
        "student_contact": record.student_contact,
        "date": record.date.isoformat(),
        "status": record.status,
    }


def mark_to_dict(record: Mark) -> dict:
    percentage = (record.score / record.total) * 100
    return {
        "id": record.id,
        "student_id": record.student_id,
        "student_name": record.student_name,
        "student_class": record.student_class,
        "section": record.section,
        "roll_number": record.roll_number,
        "student_age": record.student_age,
        "student_gender": record.student_gender,
        "student_contact": record.student_contact,
        "subject": record.subject,
        "exam": record.exam,
        "score": record.score,
        "total": record.total,
        "percentage": percentage,
        "grade": grade_from_percentage(percentage),
    }


@app.post("/attendance", status_code=201)
def create_attendance(record_data: AttendanceCreate, db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.id == record_data.student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")

    record = Attendance(**record_data.model_dump(), **student_snapshot(student))
    db.add(record)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Attendance for this student and date already exists",
        ) from error
    db.refresh(record)
    return attendance_to_dict(record)


@app.get("/attendance")
def get_attendance(student_id: int | None = None, db: Session = Depends(get_db)):
    query = db.query(Attendance)
    if student_id is not None:
        query = query.filter(Attendance.student_id == student_id)
    records = query.order_by(Attendance.date.desc(), Attendance.id.desc()).all()
    return [attendance_to_dict(record) for record in records]


@app.post("/marks", status_code=201)
def create_mark(record_data: MarkCreate, db: Session = Depends(get_db)):
    if record_data.score > record_data.total:
        raise HTTPException(status_code=422, detail="Score cannot be greater than total marks")

    student = db.query(Student).filter(Student.id == record_data.student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")

    record = Mark(**record_data.model_dump(), **student_snapshot(student))
    db.add(record)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Marks for this student, subject, and exam already exist",
        ) from error
    db.refresh(record)
    return mark_to_dict(record)


@app.get("/marks")
def get_marks(student_id: int | None = None, db: Session = Depends(get_db)):
    query = db.query(Mark)
    if student_id is not None:
        query = query.filter(Mark.student_id == student_id)
    records = query.order_by(Mark.id.desc()).all()
    return [mark_to_dict(record) for record in records]
