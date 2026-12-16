from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class MediaOut(BaseModel):
    id: int
    filename: str
    media_type: str
    is_primary: bool

    model_config = {"from_attributes": True}


class RecipeSummary(BaseModel):
    id: int
    title: str
    source_type: str
    tags: Optional[str] = None
    created_at: datetime
    primary_media: Optional[MediaOut] = None

    model_config = {"from_attributes": True}


class RecipeDetail(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    ingredients: Optional[str] = None
    steps: Optional[str] = None
    source_url: Optional[str] = None
    source_type: str
    tags: Optional[str] = None
    created_at: datetime
    status: str = "approved"
    suggested_by: Optional[str] = None
    media: List[MediaOut] = []

    model_config = {"from_attributes": True}


class VideoImportRequest(BaseModel):
    url: str
    title: Optional[str] = None


class SuggestImportRequest(BaseModel):
    url: str
    title: Optional[str] = None
    suggested_by: Optional[str] = None


class LoginRequest(BaseModel):
    password: str


class ManualRecipeCreate(BaseModel):
    title: str
    description: Optional[str] = None
    ingredients: Optional[str] = None
    steps: Optional[str] = None
