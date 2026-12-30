"""Stateless Vercel API. Each request supplies its own input, never a shared workspace."""
from collections import deque
from time import monotonic
from threading import Lock
from starlette.datastructures import UploadFile
import csv
import io
import json
import math
import re
from types import SimpleNamespace

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from engine.services.dataset_service import SAMPLE_BUILDERS
from engine.services.profiling_service import generate_full_analytics
from engine.services.analytics_service import (
    calculate_correlations, calculate_regression, calculate_group_by, calculate_hypothesis_test,
)
from engine.services.forecasting_service import run_time_series_forecast
from engine.services.anomaly_service import detect_anomalies
from engine.services.cleaning_service import apply_cleaning_pipeline, rows_to_csv_bytes, CleanRequest
from engine.services.whatif_service import run_what_if_simulation, WhatIfRequest
from engine.services.ai_copilot_service import process_copilot_query, AIChatRequest
from engine.services.report_service import build_executive_report, ReportGenerateRequest

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
LIMIT = 4_000_000

# Bound bursts on each warm function instance. Store only timestamps, never file data.
_recent = deque()
_guard = Lock()

def admit():
    now = monotonic()
    with _guard:
        while _recent and _recent[0] <= now-60:
            _recent.popleft()
        if len(_recent) >= 180:
            raise HTTPException(429, "Server busy. Retry in a minute.", headers={"Retry-After":"60"})
        _recent.append(now)



def value(cell):
    if cell is None or not str(cell).strip():
        return None
    if isinstance(cell, (dict, list)):
        raise ValueError()
    if re.fullmatch(r"[+-]?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?", str(cell).strip()):
        number = float(cell)
        if math.isfinite(number) and abs(number) < 1e15:
            return number
    return cell


def parse(text, name):
    text = text.lstrip("\ufeff")
    if name.lower().endswith(".json"):
        records = json.loads(text)
        if isinstance(records, dict):
            records = [records]
        if not isinstance(records, list) or not records or not all(isinstance(r, dict) for r in records):
            raise ValueError()
        keys = list(dict.fromkeys(k for row in records for k in row))
        source = ([row.get(k) for k in keys] for row in records)
    else:
        first = text.partition("\n")[0]
        sep = "\t" if "\t" in first else ";" if first.count(";") > first.count(",") else ","
        source = csv.reader(io.StringIO(text), delimiter=sep, strict=True)
        keys = [k.strip() for k in next(source, [])]
    if not 1 <= len(keys) <= 150 or len(set(keys)) != len(keys) or any(
        not k or len(k) > 200 or k in ("__proto__", "constructor", "prototype") for k in keys
    ):
        raise HTTPException(422, "Use 1–150 unique, nonempty column names.")
    rows = []
    for fields in source:
        if not fields:
            continue
        if len(fields) != len(keys):
            raise HTTPException(422, "Each row must match the header width.")
        if len(rows) >= 50000 or (len(rows)+1)*len(keys) > 500000:
            raise HTTPException(413, "Maximum 50,000 rows and 500,000 cells per dataset.")
        rows.append(dict(zip(keys, map(value, fields))))
    if not rows:
        raise HTTPException(422, "Include at least one data row.")
    return keys, rows


def calculate(action, h, rows, name, q, body):
    if action in ("upload", "sample", "clean"):
        extra = {}
        if action == "clean":
            h, rows, _, _ = apply_cleaning_pipeline(h, rows, CleanRequest(**body))
            text = rows_to_csv_bytes(h, rows).decode("utf-8")
            if len(text.encode()) > LIMIT or not rows:
                raise HTTPException(422, "Cleaned dataset is empty or too large.")
            extra["text"] = text
        profile = generate_full_analytics(h, rows)
        return dict(row_count=len(rows), col_count=len(h),
                    health_score=profile.quality_profile.overall_score, **extra)
    if action == "data":
        page = max(1, int(q.get("page", 1)))
        size = min(100, max(1, int(q.get("page_size", 50))))
        return dict(columns=h, rows=rows[(page-1)*size:page*size], total_rows=len(rows),
                    page=page, page_size=size, total_pages=math.ceil(len(rows)/size))
    if action == "analytics":
        profile = generate_full_analytics(h, rows)
        result = profile.model_dump(mode="json")
        # Match the label window used by the primary preview without a second upload.
        limit = len(profile.chart_data.labels)
        result["preview_series"] = {
            col.name: [row[col.name] if isinstance(row.get(col.name), (int, float)) else None
                       for row in rows[:limit]]
            for col in profile.columns if col.type == "numeric"
        }
        return result
    if action in ("correlations", "generate", "chat") and len(h)**2 * len(rows) > 5000000:
        raise HTTPException(413, "Reduce the number of columns for this analysis.")
    if action == "correlations":
        return calculate_correlations(h, rows)
    if action == "regression":
        return calculate_regression(h, rows, q["feature"], q["target"])
    if action == "groupby":
        return calculate_group_by(h, rows, q["group_col"], q.getlist("metric_cols")[:150])
    if action == "hypothesis":
        return calculate_hypothesis_test(h, rows, body["group_column"], body["segment_a"],
            body["segment_b"], body["metric_column"], body.get("confidence_level", .95))
    if action == "preview":
        return apply_cleaning_pipeline(h, rows, CleanRequest(**body))[2]
    if action == "forecast":
        return run_time_series_forecast(h, rows, q.get("metric"), q.get("dimension"),
            max(1,min(365,int(q.get("horizon",30)))), q.get("model_type","linear"),
            float(q.get("confidence",.95)))
    if action == "anomalies":
        return detect_anomalies(h, rows, q.get("method","z_score"), float(q.get("threshold",2)))
    if action == "whatif":
        return run_what_if_simulation(h, rows, WhatIfRequest(**body))
    if action == "chat":
        return process_copilot_query(h, rows, name, AIChatRequest(**body))
    if action == "generate":
        req = ReportGenerateRequest(**body)
        req.forecast_horizon = min(365,max(1,req.forecast_horizon))
        return build_executive_report(h, rows, SimpleNamespace(name=name,id=req.dataset_id), req)
    raise HTTPException(404, "Unknown analysis.")


@app.get("/api/compute")
def health():
    return {"status":"ok", "storage":"browser"}


@app.post("/api/compute")
async def compute(request: Request):
    if request.headers.get("sec-fetch-site") == "cross-site":
        raise HTTPException(403, "Use the A3 workspace.")
    admit()
    q = request.query_params
    try:
        action = q["action"]
        if action not in {"sample","upload","data","analytics","correlations","regression","groupby",
                          "hypothesis","preview","clean","forecast","anomalies","whatif","chat","generate"}:
            raise HTTPException(404, "Unknown analysis.")
        if int(request.headers.get("content-length",0)) > LIMIT + 100000:
            raise HTTPException(413, "Maximum file size is 4 MB.")
        form = await request.form(max_files=1, max_fields=3, max_part_size=65536)
        body = json.loads(form.get("options", "{}"))
        if not isinstance(body,dict):
            raise ValueError()
        if action == "sample":
            sample = SAMPLE_BUILDERS[q["sample"]]
            text, name = sample["generate"](), sample["filename"]
        else:
            file = form["file"]
            if not isinstance(file,UploadFile) or not file.filename or not file.filename.lower().endswith((".csv",".tsv",".txt",".json")):
                raise HTTPException(422,"Choose a CSV, TSV, TXT or JSON file.")
            data = await file.read(LIMIT+1)
            await file.close()
            if b"\x00" in data:
                raise HTTPException(422,"Use a UTF-8 text file.")
            if len(data) > LIMIT:
                raise HTTPException(413, "Maximum file size is 4 MB.")
            text, name = data.decode("utf-8"), file.filename
        h, rows = parse(text, name)
        if action == "whatif" and len(body.get("driver_variables",[])) > len(h):
            raise HTTPException(422, "Choose one adjustment per column.")
        result = calculate(action, h, rows, name, q, body)
        if action == "sample":
            result.update(text=text, name=name)
        if hasattr(result, "model_dump"):
            result = result.model_dump(mode="json")
        response = JSONResponse(result, headers={"Cache-Control":"private, no-store"})
        if len(response.body) > 4300000:
            raise HTTPException(413, "Result too large. Try a smaller dataset.")
        return response
    except (ValueError, TypeError, KeyError, ArithmeticError, csv.Error, IndexError, RecursionError, AttributeError):
        raise HTTPException(422, "Check the dataset format and selected columns.") from None
