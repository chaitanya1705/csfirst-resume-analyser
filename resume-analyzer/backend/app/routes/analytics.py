from __future__ import annotations

from collections import Counter, defaultdict

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Resume
from ..schemas import AnalyticsResponse, DailyUpload, SkillCount

router = APIRouter(tags=["Analytics"])


@router.get(
    "/analytics",
    response_model=AnalyticsResponse,
    summary="Aggregated analytics across all resumes",
)
def get_analytics(
    days: int = Query(30, ge=7, le=365, description="Days to include in the uploads timeline"),
    db: Session = Depends(get_db),
):
    # Load only the columns we need — avoids pulling raw_text for every row.
    rows = db.query(Resume.skills, Resume.uploaded_at).all()
    total = len(rows)

    skill_counter: Counter[str] = Counter()
    total_skills = 0
    daily_counts: dict[str, int] = defaultdict(int)

    for skills, uploaded_at in rows:
        # Skills aggregation
        if isinstance(skills, list):
            clean = [s.strip() for s in skills if isinstance(s, str) and s.strip()]
            skill_counter.update(clean)
            total_skills += len(clean)

        # Daily bucket
        if uploaded_at:
            day = uploaded_at.strftime("%Y-%m-%d")
            daily_counts[day] += 1

    avg_skills = round(total_skills / total, 1) if total else 0.0

    top_skills = [
        SkillCount(skill=skill, count=count)
        for skill, count in skill_counter.most_common(15)
    ]

    uploads_by_date = [
        DailyUpload(date=d, count=c)
        for d, c in sorted(daily_counts.items())
    ]

    return AnalyticsResponse(
        total_resumes=total,
        top_skills=top_skills,
        avg_skills_per_resume=avg_skills,
        uploads_by_date=uploads_by_date,
    )
