from typing import Optional

from pydantic import BaseModel, Field


class PlantOut(BaseModel):
    plant_id: int
    common_name: str
    scientific_name: str | None = None
    plant_type: str | None = None
    image_url: str | None = None
    image_author: str | None = None
    image_license: str | None = None
    image_source_url: str | None = None

class SymptomOut(BaseModel):
    symptom_id: int
    description: str
    location: str | None = None
    appearance: str | None = None
    color: str | None = None

class PoDOut(BaseModel):
    pest_disease_id: int
    name : str
    scientific_name: str | None = None
    type: str
    description: str | None = None
    image_url: str | None = None
    name_de: str | None = None
    organism_group: str | None = None
    eppo_code: str | None = None
    eppo_url: str | None = None
    source: str | None = None
    host_class: str | None = None  # only set when filtered by plant_id

class PoDMediaOut(BaseModel):
    """Photo + short summary of a pest/disease, fetched once from Wikimedia."""
    image_url: str | None = None
    image_author: str | None = None
    image_license: str | None = None
    image_source_url: str | None = None
    summary: str | None = None
    summary_url: str | None = None


class PoDHostOut(BaseModel):
    plant_id: int
    common_name: str
    plant_type: str | None = None
    host_class: str | None = None

class PoDSearchItemOut(BaseModel):
    pest_disease_id: int
    name: str
    scientific_name: str | None = None
    type: str
    name_de: str | None = None
    organism_group: str | None = None
    eppo_code: str | None = None
    eppo_url: str | None = None
    hosts: list[PoDHostOut] = Field(default_factory=list)

class PoDSearchOut(BaseModel):
    total: int
    items: list[PoDSearchItemOut]

class MeasureOut(BaseModel):
    measure_id: int
    title: str
    category: str | None = None
    details: str | None = None

class SymptomMetaOut(BaseModel):
    locations: list[str]
    appearances: list[str]
    colors: list[str]

class PoDTypeOut(BaseModel):
    types: list[str]

class PoDFilterMetaOut(BaseModel):
    types: list[str]
    locations: list[str]
    colors: list[str]

class DiagnoseIn(BaseModel):
    plantId: int | None = None
    symptomsText: str = ""
    location: str | None = None
    appearance: str | None = None
    color: str | None = None
    issueType: str | None = None
    limit: int = 5

class ScoreBreakdown(BaseModel):
    text_match: float = 0.0
    location_match: float = 0.0
    color_match: float = 0.0
    appearance_match: float = 0.0
    type_match: float = 0.0
    combo_bonus: float = 0.0
    # User inputs for highlighting
    user_text: str | None = None
    user_location: str | None = None
    user_color: str | None = None
    user_type: str | None = None

class DiagnoseMatchOut(BaseModel):
    pest_disease_id: int
    name: str
    scientific_name: str | None = None
    type: str
    description: str | None = None
    image_url: str | None = None
    likelihood: float  # 0..1
    why_symptom: list[str] = Field(default_factory=list)
    all_symptoms: list[str] = Field(default_factory=list)
    measures: list[MeasureOut] = []
    score_breakdown: Optional["ScoreBreakdown"] = None

class DiagnoseOut(BaseModel):
    matches: list[DiagnoseMatchOut]