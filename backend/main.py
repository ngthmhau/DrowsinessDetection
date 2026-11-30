import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError
from pymongo import AsyncMongoClient

from .app.api.routes import router as prediction_router
from .app.config import (
    ALLOWED_ORIGINS,
    ALLOWED_ORIGIN_REGEX,
    MODEL_PATH,
    MONGODB_URI,
    SLEEPALERT_JWT_SECRET,
)
from .app.features.auth.routes import router as auth_router
from .app.features.history.routes import router as history_router
from .app.features.places.routes import router as places_router
from .app.database import initialize_database
from .app.services.inference import InferenceService


@asynccontextmanager
async def lifespan(application: FastAPI):
    application.state.inference = InferenceService(MODEL_PATH)
    application.state.auth_service = None
    application.state.history_service = None
    application.state.mongo_client = None
    application.state.database_lock = asyncio.Lock()
    mongo_client = None

    if MONGODB_URI:
        if len(SLEEPALERT_JWT_SECRET) < 32:
            raise RuntimeError(
                "Set SLEEPALERT_JWT_SECRET to a random secret with at least 32 characters in backend/.env."
            )
        mongo_client = AsyncMongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000)
        application.state.mongo_client = mongo_client
        try:
            await initialize_database(application)
        except PyMongoError as error:
            logging.getLogger(__name__).error(
                "MongoDB startup connection failed (%s). Will retry on the next authenticated request.",
                type(error).__name__,
            )
        except Exception:
            await mongo_client.close()
            raise

    try:
        yield
    finally:
        if mongo_client is not None:
            await mongo_client.close()


app = FastAPI(title="SleepAlert AI API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=ALLOWED_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.exception_handler(PyMongoError)
async def database_error_handler(request, error):
    logging.getLogger(__name__).error(
        "Database request failed (%s). Check MongoDB connectivity, Atlas network access and cluster status.",
        type(error).__name__,
    )
    return JSONResponse(
        status_code=503,
        content={"detail": "Máy chủ chưa kết nối được MongoDB. Hãy kiểm tra kết nối cơ sở dữ liệu và thử lại."},
    )


app.include_router(prediction_router)
app.include_router(auth_router)
app.include_router(history_router)
app.include_router(places_router)
