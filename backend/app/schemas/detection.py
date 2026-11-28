from pydantic import BaseModel, ConfigDict, Field


class Detection(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    class_name: str = Field(alias="class")
    confidence: float
    bbox: list[float]

    def as_api_dict(self) -> dict:
        return {
            "class": self.class_name,
            "confidence": self.confidence,
            "bbox": self.bbox,
        }


class PredictionResponse(BaseModel):
    detections: list[dict]
