from __future__ import annotations

from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from sqlalchemy.orm import Session

from ..config import get_settings
from ..database import get_db
from ..models import Resume
from ..schemas import ErrorDetail, ResumeResponse
from ..services.ai_extractor import extract_resume_data
from ..services.pdf_parser import extract_text_from_pdf
from ..utils.exceptions import ResumeAnalyzerError, ResumeNotFoundError, to_http_exception
from ..utils.logging import get_logger
from ..utils.validators import validate_pdf_upload

logger = get_logger(__name__)
router = APIRouter(tags=["Resumes"])


@router.post(
    "/upload-resume",
    response_model=ResumeResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        415: {"model": ErrorDetail, "description": "Not a PDF file"},
        413: {"model": ErrorDetail, "description": "File too large"},
        422: {"model": ErrorDetail, "description": "Empty or unreadable PDF"},
        502: {"model": ErrorDetail, "description": "AI extraction failure"},
    },
    summary="Upload and analyse a resume PDF",
)
async def upload_resume(
    file: UploadFile = File(..., description="PDF resume file"),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    data = await file.read()

    try:
        validate_pdf_upload(
            filename=file.filename,
            content_type=file.content_type or "",
            data=data,
            max_mb=settings.max_file_size_mb,
        )

        raw_text = extract_text_from_pdf(data, min_length=settings.min_text_length)
        logger.info("Parsed PDF '%s' — %d chars", file.filename, len(raw_text))

        extracted = extract_resume_data(raw_text)
        logger.info(
            "AI extracted name=%r summary=%s skills=%d experience=%d education=%d",
            extracted.get("name"),
            "yes" if extracted.get("summary") else "no",
            len(extracted.get("skills", [])),
            len(extracted.get("experience", [])),
            len(extracted.get("education", [])),
        )
    except ResumeAnalyzerError as exc:
        raise to_http_exception(exc)

    resume = Resume(
        filename=file.filename,
        name=extracted["name"],
        email=extracted["email"],
        phone=extracted["phone"],
        summary=extracted["summary"],
        skills=extracted["skills"],
        experience=extracted["experience"],
        education=extracted["education"],
        raw_text=raw_text,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    logger.info("Stored resume id=%d for '%s'", resume.id, resume.name)
    return resume


@router.get(
    "/resumes",
    response_model=list[ResumeResponse],
    summary="List all uploaded resumes",
)
def list_resumes(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    return (
        db.query(Resume)
        .order_by(Resume.uploaded_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.get(
    "/resumes/{resume_id}",
    response_model=ResumeResponse,
    responses={404: {"model": ErrorDetail}},
    summary="Get a single resume by ID",
)
def get_resume(resume_id: int, db: Session = Depends(get_db)):
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise to_http_exception(ResumeNotFoundError(resume_id))
    return resume


@router.delete(
    "/resumes/{resume_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={404: {"model": ErrorDetail}},
    summary="Delete a resume",
)
def delete_resume(resume_id: int, db: Session = Depends(get_db)):
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise to_http_exception(ResumeNotFoundError(resume_id))
    db.delete(resume)
    db.commit()
