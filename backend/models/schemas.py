from pydantic import BaseModel, Field
from typing import Optional,List

class PlantOut(BaseModel):
    plant_id: int
    common_name: str
    scientific_name: str | None = None
    plant_type: str | None = None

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
    likelyhood: float  # 0..1
    why_symptom: list[str] = Field(default_factory=list)
    all_symptoms: list[str] = Field(default_factory=list)
    measures: List[MeasureOut] = []
    score_breakdown: Optional["ScoreBreakdown"] = None

class MeasureOut(BaseModel):
    measure_id: int
    title: str
    category: Optional[str] = None
    details: Optional[str] = None

class DiagnoseOut(BaseModel):
    matches: list[DiagnoseMatchOut]