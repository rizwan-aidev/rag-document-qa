import uuid
import shutil
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException, Form
from app.services.rag_service import process_document, get_session_info, clear_session, UPLOAD_DIR

router = APIRouter()

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".md"}
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    session_id: str = Form(default=None)
):
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"File type '{ext}' not supported. Use PDF, DOCX, TXT, or MD.")

    if not session_id:
        session_id = str(uuid.uuid4())

    save_path = UPLOAD_DIR / f"{session_id}_{file.filename}"
    with open(save_path, "wb") as f:
        content = await file.read()
        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(413, "File too large. Maximum size is 50MB.")
        f.write(content)

    try:
        result = process_document(str(save_path), file.filename, session_id)
        return {
            "success": True,
            "message": f"'{file.filename}' processed successfully.",
            **result
        }
    except Exception as e:
        raise HTTPException(500, f"Error processing document: {str(e)}")


@router.get("/{session_id}")
async def get_session(session_id: str):
    info = get_session_info(session_id)
    if not info["exists"]:
        raise HTTPException(404, "Session not found.")
    return info


@router.delete("/{session_id}")
async def delete_session(session_id: str):
    clear_session(session_id)
    return {"success": True, "message": "Session cleared."}
