from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from database import Base


class Recipe(Base):  # pylint: disable=too-few-public-methods
    __tablename__ = "recipes"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    ingredients = Column(String, nullable=True)
    steps = Column(String, nullable=True)
    source_url = Column(String, nullable=True)
    source_type = Column(String, nullable=False, default="manual")
    tags = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, nullable=False, default="approved")
    suggested_by = Column(String, nullable=True)

    media = relationship("Media", back_populates="recipe", cascade="all, delete-orphan")


class Media(Base):  # pylint: disable=too-few-public-methods
    __tablename__ = "media"

    id = Column(Integer, primary_key=True, index=True)
    recipe_id = Column(Integer, ForeignKey("recipes.id"), nullable=False)
    filename = Column(String, nullable=False)
    media_type = Column(String, nullable=False)
    is_primary = Column(Boolean, default=False)

    recipe = relationship("Recipe", back_populates="media")
