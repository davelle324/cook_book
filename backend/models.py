from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Table
from sqlalchemy.orm import relationship
from database import Base


recipe_cookbooks = Table(
    "recipe_cookbooks", Base.metadata,
    Column("recipe_id", Integer, ForeignKey("recipes.id", ondelete="CASCADE"), primary_key=True),
    Column("cookbook_id", Integer, ForeignKey("cookbooks.id", ondelete="CASCADE"), primary_key=True),
)


class Cookbook(Base):  # pylint: disable=too-few-public-methods
    __tablename__ = "cookbooks"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, unique=True)
    description = Column(String, nullable=True)
    is_community = Column(Boolean, nullable=False, default=False)
    is_favorites = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    recipes = relationship("Recipe", secondary=recipe_cookbooks, back_populates="cookbooks")

    @property
    def recipe_count(self):
        return sum(1 for r in self.recipes if r.status == "approved")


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
    time_minutes = Column(Integer, nullable=True)
    cookbook_id = Column(Integer, ForeignKey("cookbooks.id"), nullable=True)  # kept, unused
    inspired_from = Column(String, nullable=True)
    cuisine = Column(String, nullable=True)
    is_favorite = Column(Boolean, nullable=False, default=False)

    cookbooks = relationship("Cookbook", secondary=recipe_cookbooks, back_populates="recipes")
    media = relationship("Media", back_populates="recipe", cascade="all, delete-orphan")


class SiteSetting(Base):  # pylint: disable=too-few-public-methods
    __tablename__ = "site_settings"

    key = Column(String, primary_key=True)
    value = Column(String, nullable=True)


class Media(Base):  # pylint: disable=too-few-public-methods
    __tablename__ = "media"

    id = Column(Integer, primary_key=True, index=True)
    recipe_id = Column(Integer, ForeignKey("recipes.id"), nullable=False)
    filename = Column(String, nullable=False)
    media_type = Column(String, nullable=False)
    is_primary = Column(Boolean, default=False)

    recipe = relationship("Recipe", back_populates="media")
