
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database.connection import init_db

from app.api.rooms import router as rooms_router
from app.api.speech import router as speech_router
from app.websocket.room_socket import router as websocket_router


app = FastAPI(
    title="ConvoBridge API",
    description="Backend API for the ConvoBridge conference assistant",
    version="1.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup_event():
    init_db()


app.include_router(rooms_router)
app.include_router(websocket_router)
app.include_router(speech_router)


@app.get("/")
def home():
    return {
        "message": "ConvoBridge backend is running",
        "status": "ok",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}
