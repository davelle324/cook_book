from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel


class CookbookOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    is_community: bool
    is_favorites: bool = False
    created_at: datetime
    recipe_count: int = 0

    model_config = {"from_attributes": True}


class CookbookCreate(BaseModel):
    name: str
    description: Optional[str] = None


class MediaOut(BaseModel):
    id: int
    filename: str
    media_type: str
    is_primary: bool

    model_config = {"from_attributes": True}


class RecipeSummary(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    ingredients: Optional[str] = None
    source_type: str
    tags: Optional[str] = None
    inspired_from: Optional[str] = None
    cuisine: Optional[str] = None
    is_favorite: bool = False
    created_at: datetime
    time_minutes: Optional[int] = None
    primary_media: Optional[MediaOut] = None
    cookbooks: List[CookbookOut] = []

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
    time_minutes: Optional[int] = None
    cookbooks: List[CookbookOut] = []
    inspired_from: Optional[str] = None
    cuisine: Optional[str] = None
    is_favorite: bool = False
    media: List[MediaOut] = []

    model_config = {"from_attributes": True}


class SettingOut(BaseModel):
    key: str
    value: Optional[str] = None

    model_config = {"from_attributes": True}


class SettingUpdate(BaseModel):
    value: Optional[str] = None


class VideoImportRequest(BaseModel):
    url: str
    title: Optional[str] = None


class SuggestImportRequest(BaseModel):
    url: str
    title: Optional[str] = None
    suggested_by: Optional[str] = None


class LoginRequest(BaseModel):
    password: str


class BulkUpdateRequest(BaseModel):
    ids: List[int]
    cookbook_ids_set: Optional[List[int]] = None
    cuisine: Optional[str] = None
    tags_add: Optional[str] = None
    tags_replace: Optional[str] = None
    inspired_from_add: Optional[str] = None
    inspired_from_replace: Optional[str] = None
    time_minutes: Optional[int] = None


class ManualRecipeCreate(BaseModel):
    title: str
    description: Optional[str] = None
    ingredients: Optional[str] = None
    steps: Optional[str] = None


class ValueCount(BaseModel):
    value: str
    count: int


class StatsOut(BaseModel):
    total_recipes: int
    total_cookbooks: int
    total_media: int = 0
    source_breakdown: Dict[str, int]
    top_tags: List[ValueCount]
    top_cuisines: List[ValueCount]
    top_inspired_from: List[ValueCount]
    avg_time_minutes: Optional[float] = None


class ValuesOut(BaseModel):
    tags: List[str]
    cuisines: List[str]
    inspired_from: List[str]


class RenameValueRequest(BaseModel):
    field: str
    old_value: str
    new_value: str
