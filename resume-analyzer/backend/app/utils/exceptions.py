from fastapi import HTTPException, status


class ResumeAnalyzerError(Exception):
    """Base exception for all domain errors."""
    def __init__(self, message: str, status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class InvalidFileTypeError(ResumeAnalyzerError):
    def __init__(self, filename: str):
        super().__init__(
            f"'{filename}' is not a PDF file. Only PDF uploads are accepted.",
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
        )


class FileTooLargeError(ResumeAnalyzerError):
    def __init__(self, size_mb: float, limit_mb: int):
        super().__init__(
            f"File is {size_mb:.1f} MB, which exceeds the {limit_mb} MB limit.",
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
        )


class PDFParseError(ResumeAnalyzerError):
    def __init__(self, detail: str = ""):
        msg = "Could not parse the PDF file."
        if detail:
            msg += f" {detail}"
        super().__init__(msg, status.HTTP_422_UNPROCESSABLE_ENTITY)


class EmptyResumeError(ResumeAnalyzerError):
    def __init__(self):
        super().__init__(
            "The PDF appears to be empty or contains no readable text. "
            "Scanned image-only PDFs are not supported.",
            status.HTTP_422_UNPROCESSABLE_ENTITY,
        )


class AIExtractionError(ResumeAnalyzerError):
    def __init__(self, detail: str = ""):
        msg = "AI extraction failed."
        if detail:
            msg += f" {detail}"
        super().__init__(msg, status.HTTP_502_BAD_GATEWAY)


class ResumeNotFoundError(ResumeAnalyzerError):
    def __init__(self, resume_id: int):
        super().__init__(
            f"Resume with id={resume_id} was not found.",
            status.HTTP_404_NOT_FOUND,
        )


def to_http_exception(exc: ResumeAnalyzerError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.message)
