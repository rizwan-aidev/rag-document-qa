import os
import uuid
from pathlib import Path
from typing import List

from langchain_community.document_loaders import PyPDFLoader, TextLoader, Docx2txtLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_openai import ChatOpenAI
from langchain.chains import ConversationalRetrievalChain
from langchain.memory import ConversationBufferWindowMemory

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
CHROMA_DIR = Path("chroma_db")

embeddings = OpenAIEmbeddings(model="text-embedding-3-small")
splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)

# In-memory store: {session_id: {"vectorstore": ..., "chain": ..., "files": [...]}}
sessions: dict = {}


def load_document(file_path: str, filename: str):
    ext = Path(filename).suffix.lower()
    if ext == ".pdf":
        loader = PyPDFLoader(file_path)
    elif ext == ".docx":
        loader = Docx2txtLoader(file_path)
    elif ext in [".txt", ".md"]:
        loader = TextLoader(file_path)
    else:
        raise ValueError(f"Unsupported file type: {ext}")
    return loader.load()


def process_document(file_path: str, filename: str, session_id: str) -> dict:
    docs = load_document(file_path, filename)
    chunks = splitter.split_documents(docs)

    persist_path = str(CHROMA_DIR / session_id)

    if session_id in sessions and sessions[session_id].get("vectorstore"):
        vectorstore = sessions[session_id]["vectorstore"]
        vectorstore.add_documents(chunks)
    else:
        vectorstore = Chroma.from_documents(
            documents=chunks,
            embedding=embeddings,
            persist_directory=persist_path
        )

    llm = ChatOpenAI(model="gpt-4o-mini", temperature=0, streaming=True)
    memory = ConversationBufferWindowMemory(
        k=10,
        memory_key="chat_history",
        return_messages=True,
        output_key="answer"
    )
    chain = ConversationalRetrievalChain.from_llm(
        llm=llm,
        retriever=vectorstore.as_retriever(search_kwargs={"k": 5}),
        memory=memory,
        return_source_documents=True,
    )

    if session_id not in sessions:
        sessions[session_id] = {"files": []}

    sessions[session_id]["vectorstore"] = vectorstore
    sessions[session_id]["chain"] = chain
    sessions[session_id]["files"].append(filename)

    return {
        "session_id": session_id,
        "filename": filename,
        "chunks_created": len(chunks),
        "total_files": len(sessions[session_id]["files"])
    }


def ask_question(session_id: str, question: str) -> dict:
    if session_id not in sessions or "chain" not in sessions[session_id]:
        raise ValueError("Session not found. Please upload a document first.")

    chain = sessions[session_id]["chain"]
    result = chain.invoke({"question": question})

    sources = []
    for doc in result.get("source_documents", []):
        source = {
            "page": doc.metadata.get("page", "N/A"),
            "source": doc.metadata.get("source", "document"),
            "snippet": doc.page_content[:200] + "..."
        }
        if source not in sources:
            sources.append(source)

    return {
        "answer": result["answer"],
        "sources": sources[:3],
        "session_id": session_id
    }


def get_session_info(session_id: str) -> dict:
    if session_id not in sessions:
        return {"exists": False}
    return {
        "exists": True,
        "files": sessions[session_id]["files"],
        "session_id": session_id
    }


def clear_session(session_id: str):
    if session_id in sessions:
        del sessions[session_id]
    persist_path = CHROMA_DIR / session_id
    if persist_path.exists():
        import shutil
        shutil.rmtree(persist_path)
