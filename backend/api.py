from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import io
import math
import traceback
import urllib.parse
from sqlalchemy import create_engine
from typing import Optional

# Import local modules
from validation import validate_data
from kpi import calculate_kpis

app = FastAPI(title="Inventory Data Validation API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class DBConnectionPayload(BaseModel):
    db_type: str
    host: str
    port: str
    database: str
    username: str
    password: str
    query: str

def sanitize_data(data):
    """Recursively replace NaN/Inf for JSON compliance."""
    if isinstance(data, dict):
        return {k: sanitize_data(v) for k, v in data.items()}
    elif isinstance(data, list):
        return [sanitize_data(v) for v in data]
    elif isinstance(data, float):
        if math.isnan(data) or math.isinf(data):
            return None
    return data

@app.post("/api/validate")
async def validate_file_endpoint(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        if file.filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(contents))
        else:
            df = pd.read_excel(io.BytesIO(contents))
            
        validation_results = validate_data(df)
        kpi_results = calculate_kpis(df)
        return sanitize_data({
            "status": "success",
            "validation": validation_results,
            **kpi_results
        })
    except Exception as e:
        traceback.print_exc()
        return {"status": "error", "message": str(e)}

@app.post("/api/validate_db")
async def validate_db_endpoint(payload: DBConnectionPayload):
    try:
        user = urllib.parse.quote_plus(payload.username)
        pwd = urllib.parse.quote_plus(payload.password)
        db = urllib.parse.quote_plus(payload.database)
        
        if payload.db_type == 'oracle':
            uri = f"oracle+oracledb://{user}:{pwd}@{payload.host}:{payload.port}/?service_name={db}"
        elif payload.db_type == 'sqlserver':
            uri = f"mssql+pymssql://{user}:{pwd}@{payload.host}:{payload.port}/{db}"
        else:
            return {"status": "error", "message": f"Unsupported DB Type: {payload.db_type}"}
            
        engine = create_engine(uri)
        df = pd.read_sql(payload.query, engine)
        
        validation_results = validate_data(df)
        kpi_results = calculate_kpis(df)
        return sanitize_data({
            "status": "success",
            "validation": validation_results,
            **kpi_results
        })
    except Exception as e:
        traceback.print_exc()
        return {"status": "error", "message": str(e)}

@app.post("/api/test_db_connection")
async def test_db_connection_endpoint(payload: DBConnectionPayload):
    try:
        user = urllib.parse.quote_plus(payload.username)
        pwd = urllib.parse.quote_plus(payload.password)
        db = urllib.parse.quote_plus(payload.database)
        
        if payload.db_type == 'oracle':
            uri = f"oracle+oracledb://{user}:{pwd}@{payload.host}:{payload.port}/?service_name={db}"
        elif payload.db_type == 'sqlserver':
            uri = f"mssql+pymssql://{user}:{pwd}@{payload.host}:{payload.port}/{db}"
        else:
            return {"status": "error", "message": f"Unsupported DB Type: {payload.db_type}"}
            
        engine = create_engine(uri)
        df = pd.read_sql(payload.query, engine)
        return {
            "status": "success",
            "message": "Connected successfully"
        }
    except Exception as e:
        traceback.print_exc()
        return {"status": "error", "message": "Connection failed - check credentials"}

@app.get("/health")
async def health():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
