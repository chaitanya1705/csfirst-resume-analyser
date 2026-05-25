import fitz  # PyMuPDF

from ..utils.exceptions import PDFParseError, EmptyResumeError
from ..utils.logging import get_logger

logger = get_logger(__name__)


def extract_text_from_pdf(data: bytes, min_length: int = 100) -> str:
    """
    Extract plain text from a PDF byte payload.

    Raises PDFParseError for corrupt/encrypted files and EmptyResumeError
    when the extracted text is below the minimum usable length.
    """
    try:
        doc = fitz.open(stream=data, filetype="pdf")
    except fitz.FileDataError as exc:
        raise PDFParseError(f"Corrupt or unreadable PDF: {exc}") from exc

    if doc.is_encrypted:
        doc.close()
        raise PDFParseError("PDF is password-protected.")

    pages_text: list[str] = []
    for page in doc:
        pages_text.append(page.get_text())
    doc.close()

    text = "\n".join(pages_text).strip()
    logger.debug("Extracted %d characters from PDF (%d pages)", len(text), len(pages_text))

    if len(text) < min_length:
        raise EmptyResumeError()

    return text
