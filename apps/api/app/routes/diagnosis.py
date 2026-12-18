from fastapi import APIRouter

from app.database import DbConn
from app.models.schemas import DiagnoseIn, DiagnoseOut
from app.services.diagnosis_engine import run_diagnose

router = APIRouter(tags=["Diagnosis"])

@router.post("/diagnose", response_model=DiagnoseOut)
async def diagnose(payload: DiagnoseIn, conn: DbConn):
    return await run_diagnose(payload, conn)