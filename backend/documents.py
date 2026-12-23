import logging
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Depends
from sqlalchemy import text
from database import engine
from auth import get_current_user
from chunker import chunk_pages
from document_extractor import extract_pages
from vector_store import delete_document, save_chunks
from embeddings import embed_texts
logger = logging.getLogger(__name__)


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/documents", tags=["documents"])
allowed_extensions={".pdf", ".docx", ".txt"}
max_file_size=10*1024*1024

@router.post("/upload")
def upload_document(
    file: UploadFile = File(...),
    visibility: str = Form("PRIVATE"),
    user: dict = Depends(get_current_user)
): 
    if(user['role']!="expert"):
        raise HTTPException(status_code=403, detail="only experts can upload files")

    if not file.filename:
        raise HTTPException(status_code=400, detail="filename is required")

    extension="."+file.filename.split(".")[-1].lower()
    if extension not in allowed_extensions:
        raise HTTPException(status_code=400, detail="only pdf, docx and txt files are allowed")

    visibility=visibility.upper()
    if visibility not in {"PUBLIC","PRIVATE"}:
        raise HTTPException(status_code=400, detail="invalid visibility")

    content = file.file.read(max_file_size + 1)
    if not content:
        raise HTTPException(status_code=400, detail="file is empty")

    if len(content)>max_file_size:
        raise HTTPException(status_code=413, detail="maximum filesize is 10MB")

    try:
        pages = extract_pages(content, extension)
    except Exception:
        logger.exception("Text extraction failed for %s", file.filename)
        raise HTTPException(status_code=400, detail="Unable to extract text from this document")

    chunks = chunk_pages(pages)
    if not chunks:
        raise HTTPException(status_code=400, detail="No text found in the document")

    embeddings= embed_texts([chunk["text"] for chunk in chunks])
    print("chunks:", len(chunks), "embeddings:", len(embeddings))

    # try:
    #     extracted_text = extract_text(content, extension)
    # except Exception:
    #     raise HTTPException(status_code=400, detail="Unable to extract text from this document")
        

    # if not extracted_text:
    #     raise HTTPException(status_code=400, detail="No text found in the document")

    query=text("""
        insert into documents(expert_id, name, visibility) values
        (:expert_id, :name, :visibility)
        returning document_id, name, visibility, created_at
    """)

    document = None
    try:
        # if saving the chunks fails, the document row is rolled back too
        with engine.begin() as connection:
            document = connection.execute(
                query,
                {
                    "expert_id": user["user_id"],
                    "name": file.filename,
                    "visibility": visibility
                }
            ).mappings().one()
            save_chunks(
                str(document["document_id"]),
                str(user["user_id"]),
                file.filename,
                visibility,
                chunks,
            )
    except Exception:
        logger.exception("Saving failed for %s", file.filename)
        if document is not None:
            delete_document(str(document["document_id"]))
        raise HTTPException(status_code=500, detail="Unable to save this document")

    return {
        **dict(document),
        "pages_with_text": len(pages),
        "chunk_count": len(chunks),
    }