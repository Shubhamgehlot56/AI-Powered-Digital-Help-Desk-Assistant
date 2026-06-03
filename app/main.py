from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# routers
from app.modules.auth.routes import router as auth_router
from app.modules.session.router import router as session_router
from app.modules.ingestion.router import router as ingest_router


from app.modules.ask.router import router as ask_router
from app.modules.document.router import router as doc_router
from app.modules.document.router1 import router as user_doc_router

from app.modules.admin.router import router as admin_router
from app.modules.user.router import router as user_router
from app.modules.make_public.router import router as make_public_router
from app.modules.appointment.router import router as appointment_router
from app.modules.admin_auth.router import router as admin_auth_router

from app.database import Base, engine

Base.metadata.create_all(bind=engine)

app = FastAPI()

# include routers
app.include_router(auth_router, tags=["Auth"])
app.include_router(user_router, tags=["User"])
app.include_router(doc_router, tags=["Document"])
app.include_router(user_doc_router, tags=["User Document"])
app.include_router(ask_router, tags=["Ask"])
app.include_router(ingest_router, tags=["Ingestion"])
app.include_router(session_router, tags=["Session"])
app.include_router(admin_router, tags=["Admin"])
app.include_router(make_public_router, tags=["Public_Q"])
app.include_router(appointment_router, tags=["Appointment"])
app.include_router(admin_auth_router, tags=["Admin Auth"])

# CORS
origins = [
    "http://localhost:5173"
    #  "https://reyes-uncrannied-von.ngrok-free.dev",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "RAG Backend Running 🚀"}