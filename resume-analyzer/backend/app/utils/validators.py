from fastapi import UploadFile

from .exceptions import InvalidFileTypeError, FileTooLargeError, PDFParseError

PDF_MAGIC = b"%PDF"
PDF_MIME = "application/pdf"


def validate_pdf_upload(filename: str, content_type: str, data: bytes, max_mb: int) -> None:
    """Validate that the uploaded file is a real PDF within the allowed size."""
    _check_extension_and_mime(filename, content_type)
    _check_file_size(data, max_mb)
    _check_magic_bytes(filename, data)


def _check_extension_and_mime(filename: str, content_type: str) -> None:
    name_ok = filename.lower().endswith(".pdf")
    mime_ok = content_type in (PDF_MIME, "application/octet-stream", "binary/octet-stream")
    if not name_ok:
        raise InvalidFileTypeError(filename)
    # Some browsers send octet-stream, so only hard-reject clearly wrong MIME types.
    if not mime_ok and content_type.startswith("text/"):
        raise InvalidFileTypeError(filename)


def _check_file_size(data: bytes, max_mb: int) -> None:
    size_mb = len(data) / (1024 * 1024)
    if size_mb > max_mb:
        raise FileTooLargeError(size_mb, max_mb)


def _check_magic_bytes(filename: str, data: bytes) -> None:
    if not data[:4] == PDF_MAGIC:
        raise PDFParseError("File does not have a valid PDF header.")
