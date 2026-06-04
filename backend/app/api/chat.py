from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from app.services.rag_service import ask_question
import json

router = APIRouter()


class ChatRequest(BaseModel):
    session_id: str
    question: str


@router.post("/")
async def chat(request: ChatRequest):
    if not request.question.strip():
        raise HTTPException(400, "Question cannot be empty.")

    try:
        result = ask_question(request.session_id, request.question)
        return result
    except ValueError as e:
        raise HTTPException(404, str(e))
    except Exception as e:
        raise HTTPException(500, f"Error generating answer: {str(e)}")


@router.get("/history/{session_id}")
async def get_chat_history(session_id: str):
    from app.services.rag_service import sessions
    if session_id not in sessions:
        raise HTTPException(404, "Session not found.")
    chain = sessions[session_id].get("chain")
    if not chain:
        return {"history": []}
    memory = chain.memory
    messages = memory.chat_memory.messages
    history = []
    for i in range(0, len(messages), 2):
        if i + 1 < len(messages):
            history.append({
                "question": messages[i].content,
                "answer": messages[i + 1].content
            })
    return {"history": history, "session_id": session_id}
