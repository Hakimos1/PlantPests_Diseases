from fastapi import APIRouter, Depends
from backend.database import get_db_connection
from backend.models.schemas import DiagnoseIn, DiagnoseOut
from backend.services.diagnosis_engine import run_diagnose

router = APIRouter(tags=["Diagnosis"])

@router.post("/diagnose", response_model=DiagnoseOut)
async def diagnose(payload: DiagnoseIn, conn=Depends(get_db_connection)):
    return await run_diagnose(payload, conn)