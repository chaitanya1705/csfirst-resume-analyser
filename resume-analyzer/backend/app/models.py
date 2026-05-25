from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, Text, DateTime, JSON

from .database import Base


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)

    # Contact info
    name = Column(String(255), nullable=True, index=True)
    email = Column(String(255), nullable=True, index=True)
    phone = Column(String(50), nullable=True)

    # AI-generated fields
    summary = Column(Text, nullable=True)
    skills = Column(JSON, nullable=True)       # list[str]
    experience = Column(JSON, nullable=True)   # list[ExperienceEntry]
    education = Column(JSON, nullable=True)    # list[EducationEntry]

    raw_text = Column(Text, nullable=True)
    uploaded_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
