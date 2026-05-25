from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, field_validator


# ── Sub-schemas ────────────────────────────────────────────────────────────────

class ExperienceEntry(BaseModel):
    company: Optional[str] = None
    title: Optional[str] = None
    duration: Optional[str] = None
    description: Optional[str] = None


class EducationEntry(BaseModel):
    institution: Optional[str] = None
    degree: Optional[str] = None
    field: Optional[str] = None
    year: Optional[str] = None


# ── Resume ─────────────────────────────────────────────────────────────────────

class ResumeResponse(BaseModel):
    id: int
    filename: str
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    summary: Optional[str] = None
    skills: list[str] = []
    experience: list[Any] = []
    education: list[Any] = []
    uploaded_at: datetime

    model_config = {"from_attributes": True}

    @field_validator("skills", "experience", "education", mode="before")
    @classmethod
    def coerce_none_to_list(cls, v: Any) -> list:
        return v if v is not None else []


# ── Analytics ──────────────────────────────────────────────────────────────────

class SkillCount(BaseModel):
    skill: str
    count: int


class DailyUpload(BaseModel):
    date: str   # ISO date string "YYYY-MM-DD"
    count: int


class AnalyticsResponse(BaseModel):
    total_resumes: int
    top_skills: list[SkillCount]
    avg_skills_per_resume: float
    uploads_by_date: list[DailyUpload]


# ── Shared ─────────────────────────────────────────────────────────────────────

class ErrorDetail(BaseModel):
    detail: str
