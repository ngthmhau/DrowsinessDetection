from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .app.api.routes import router
from .app.config import ALLOWED_ORIGINS, ALLOWED_ORIGIN_REGEX, MODEL_PATH
from .app.services.inference import InferenceService


@asynccontextmanager
async def lifespan(application: FastAPI):
    application.state.inference = InferenceService(MODEL_PATH)
    yield


app = FastAPI(title="SleepAlert AI API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=ALLOWED_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router)
