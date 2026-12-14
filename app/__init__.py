
from sqlalchemy import inspect, text

from app.database import Base, engine
from app.models import Attendance, Mark, Student

Base.metadata.create_all(bind=engine)


def migrate_record_student_details():
    """Add and backfill full student snapshots on existing attendance/marks rows."""
    snapshot_columns = {
        "student_name": "VARCHAR(100)",
        "student_class": "VARCHAR(20)",
        "section": "VARCHAR(10)",
        "roll_number": "INTEGER",
        "student_age": "INTEGER",
        "student_gender": "VARCHAR(20)",
        "student_contact": "VARCHAR(10)",
    }

    with engine.begin() as connection:
        inspector = inspect(connection)
        for table_name in ("attendance", "marks"):
            existing_columns = {
                column["name"] for column in inspector.get_columns(table_name)
            }
            for column_name, column_type in snapshot_columns.items():
                if column_name not in existing_columns:
                    connection.execute(
                        text(
                            f'ALTER TABLE "{table_name}" '
                            f'ADD COLUMN "{column_name}" {column_type}'
                        )
                    )

            connection.execute(
                text(
                    f'''UPDATE "{table_name}" AS record
                        SET "student_name" = student.name,
                            "student_class" = student.student_class,
                            "section" = student.section,
                            "roll_number" = student.roll_number,
                            "student_age" = student.age,
                            "student_gender" = student.gender,
                            "student_contact" = student.contact
                        FROM students AS student
                        WHERE record.student_id = student.id'''
                )
            )
            for column_name in snapshot_columns:
                connection.execute(
                    text(
                        f'ALTER TABLE "{table_name}" '
                        f'ALTER COLUMN "{column_name}" SET NOT NULL'
                    )
                )


migrate_record_student_details()

print("Student, attendance, and marks database tables are ready!")
