import logging
from contextlib import asynccontextmanager

import db
import httpx
import lti
from config import FRONTEND_URL, LEVEL_IDS
from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

logger = logging.getLogger("uvicorn.error")


# function for preparing the database on startup
@asynccontextmanager
async def lifespan(app: FastAPI):
    db.init_db()
    yield


app = FastAPI(title="BashHero LTI backend", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
app.include_router(lti.router)


# class for level result data sent by the frontend
class ResultPayload(BaseModel):
    levelId: str
    duration: float
    WPM: int
    Errors: int
    Accuracy: float
    earnedPoints: int
    Tabs: int | None = None
    timestamp: str

def to_result_payload(result: db.Result) -> ResultPayload:
    return ResultPayload(
        levelId=result.level_id,
        duration=result.duration,
        WPM=result.wpm,
        Errors=result.errors,
        Accuracy=result.accuracy,
        earnedPoints=result.earned_points,
        Tabs=result.tabs,
        timestamp=result.timestamp,
    )

# endpoint for checking if the backend is running
@app.get("/health")
def health(response: Response) -> dict[str, str]:
    if not db.is_db_ready():
        response.status_code = 503
        return {"status": "error", "database": "unavailable"}
    return {"status": "ok", "database": "ok"}


# endpoint for saving a level result and updating the grade
@app.post("/api/results", status_code=204)
def save_result(
    payload: ResultPayload,
    user: dict = Depends(lti.get_current_user),
):
    if (
        payload.levelId not in LEVEL_IDS
        or not (-1 <= payload.WPM < 500)
        or payload.duration <= 0
        or payload.Errors < -1
    ):
        raise HTTPException(status_code=422, detail="Invalid result data")

    db.insert_result(
        db.Result(
            user_id=user["sub"],
            level_id=payload.levelId,
            duration=payload.duration,
            wpm=payload.WPM,
            errors=payload.Errors,
            accuracy=payload.Accuracy,
            earned_points=payload.earnedPoints,
            tabs=payload.Tabs,
            timestamp=payload.timestamp
        )
    )

    completed = len(db.get_completed_level_ids(user["sub"]) & LEVEL_IDS) # number of distinct finished levels
    lineitem = user.get("ags_lineitem")
    if not lineitem:
        logger.warning("Missing lineitem: activity does not accept grades from the tool")
    else:
        try:
            lti.send_grade(user["sub"], lineitem, completed)
        except (httpx.HTTPError, KeyError, ValueError):
            logger.exception("Failed to send grade to Moodle")
    return Response(status_code=204)

@app.get("/api/results")
def get_result(
    levelId: str | None = None,
    user: dict = Depends(lti.get_current_user),
) -> ResultPayload | list[ResultPayload]:
    if levelId is None:
        results = db.get_user_results(user["sub"])
        return [to_result_payload(result) for result in results]

    result = db.get_one_result(user["sub"], levelId)

    if result is None:
        raise HTTPException(status_code=404, detail="Result not found")

    return to_result_payload(result)

@app.get("/api/totaltime")
def get_total_time(user: dict = Depends(lti.get_current_user)) -> str:
    return db.get_user_total_time(user["sub"])
