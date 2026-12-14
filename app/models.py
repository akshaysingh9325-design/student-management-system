from pydantic import BaseModel, Field
from sqlalchemy import Column, Date, Float, ForeignKey, Integer, String, UniqueConstraint
from app.database import Base


class Student(Base):
    __tablename__ = "students"
    __table_args__ = (
        UniqueConstraint("student_class", "roll_number", name="uq_class_roll_number"),
    )

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String(20), nullable=False)
    student_class = Column(String(20), nullable=False)
    section = Column(String(10), nullable=False)
    roll_number = Column(Integer, nullable=False)
    contact = Column(String(10), nullable=False)


class Attendance(Base):
    __tablename__ = "attendance"
    __table_args__ = (
        UniqueConstraint("student_id", "date", name="uq_attendance_student_date"),
    )

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    student_name = Column(String(100), nullable=False)
    student_class = Column(String(20), nullable=False)
    section = Column(String(10), nullable=False)
    roll_number = Column(Integer, nullable=False)
    student_age = Column(Integer, nullable=False)
    student_gender = Column(String(20), nullable=False)
    student_contact = Column(String(10), nullable=False)
    date = Column(Date, nullable=False, index=True)
    status = Column(String(20), nullable=False)


class Mark(Base):
    __tablename__ = "marks"
    __table_args__ = (
        UniqueConstraint("student_id", "subject", "exam", name="uq_marks_student_subject_exam"),
    )

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    student_name = Column(String(100), nullable=False)
    student_class = Column(String(20), nullable=False)
    section = Column(String(10), nullable=False)
    roll_number = Column(Integer, nullable=False)
    student_age = Column(Integer, nullable=False)
    student_gender = Column(String(20), nullable=False)
    student_contact = Column(String(10), nullable=False)
    subject = Column(String(50), nullable=False)
    exam = Column(String(30), nullable=False)
    score = Column(Float, nullable=False)
    total = Column(Float, nullable=False)


class StudentCreate(BaseModel):
    name: str = Field(strict=True, min_length=1, max_length=100)
    age: int = Field(gt=0, le=120)
    gender: str = Field(min_length=1, max_length=20)
    student_class: str = Field(default="1", min_length=1, max_length=20)
    section: str = Field(default="A", min_length=1, max_length=10)
    roll_number: int = Field(ge=1, le=50)
    contact: int = Field(strict=True, ge=1_000_000_000, le=9_999_999_999)
