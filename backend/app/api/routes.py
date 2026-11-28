from fastapi import APIRouter, File, HTTPException, Request, UploadFile

from ..schemas.detection import PredictionResponse

router = APIRouter()


@router.get("/health")
def health(request: Request):
    return request.app.state.inference.health()


@router.post("/predict", response_model=PredictionResponse)
async def predict(request: Request, file: UploadFile = File(...)):
    if file.content_type not in ("image/jpeg", "image/png"):
        raise HTTPException(status_code=400, detail="Only JPEG and PNG images are supported")
    image_bytes = await file.read()
    try:
        detections = request.app.state.inference.predict(image_bytes)
    except ValueError as error:
        status = 413 if str(error) == "Image too large" else 400
        raise HTTPException(status_code=status, detail=str(error)) from error
    finally:
        await file.close()
    return {"detections": detections}
