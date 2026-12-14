from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..auth.dependencies import get_current_user
from .service import PlacesUnavailable, search_places

router = APIRouter(prefix="/places", tags=["Nearby places"])


class NearbyRequest(BaseModel):
    latitude: float = Field(ge=-90, le=90, allow_inf_nan=False)
    longitude: float = Field(ge=-180, le=180, allow_inf_nan=False)


class NearbyPlace(BaseModel):
    id: str
    name: str
    category: Literal["rest_area", "cafe", "parking", "lodging"]
    latitude: float
    longitude: float
    distance_meters: int
    address: str | None


class NearbyResponse(BaseModel):
    places: list[NearbyPlace]
    radius_meters: int
    source: str


@router.post("/nearby", response_model=NearbyResponse, dependencies=[Depends(get_current_user)])
def nearby(payload: NearbyRequest):
    try:
        return search_places(payload.latitude, payload.longitude)
    except PlacesUnavailable as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
