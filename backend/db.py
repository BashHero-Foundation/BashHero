import sqlite3
from datetime import datetime, timezone

from config import DB_PATH
from pydantic import BaseModel


class Result(BaseModel):
    user_id: str
    level_id: str
    duration: float
    wpm: int
    errors: int
    accuracy: float
    earned_points: int
    tabs: int | None = None
    timestamp: str

# function for opening a connection to the database
def connect() -> sqlite3.Connection:
    return sqlite3.connect(DB_PATH, timeout=10.0)


# function for creating tables on startup
def init_db() -> None:
    with connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS level_results (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                level_id TEXT NOT NULL,
                duration REAL NOT NULL,
                wpm INTEGER NOT NULL,
                errors INTEGER NOT NULL,
                accuracy REAL NOT NULL,
                earned_points INTEGER NOT NULL,
                tabs INTEGER,
                created_at TEXT NOT NULL
            )
            """
        )


# function for checking if the database is reachable and the table exists
def is_db_ready() -> bool:
    try:
        with connect() as conn:
            row = conn.execute(
                "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'level_results'"
            ).fetchone()
        return row is not None
    except sqlite3.Error:
        return False


# function for saving a single level result
def insert_result(
    result: Result
) -> None:
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO level_results (user_id, level_id, duration, wpm, errors, accuracy, earned_points, tabs, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (result.user_id, result.level_id, result.duration, result.wpm, result.errors, result.accuracy, result.earned_points, result.tabs, datetime.now(timezone.utc).isoformat()),
        )


# function for reading ids of all levels finished by the user
def get_completed_level_ids(user_id: str) -> set[str]:
    with connect() as conn:
        rows = conn.execute(
            "SELECT DISTINCT level_id FROM level_results WHERE user_id = ?", (user_id,)
        ).fetchall()
    return {row[0] for row in rows}

def get_one_result(user_id: str, level_id: str) -> Result | None:
    with connect() as conn:
        result = conn.execute(
            """
            SELECT user_id, level_id, duration, wpm, errors, accuracy, earned_points, tabs, created_at
            FROM level_results
            WHERE user_id = ? AND level_id = ?
            ORDER BY earned_points DESC, wpm DESC, accuracy DESC, errors ASC, duration ASC, id DESC
            LIMIT 1
            """,
            (user_id, level_id)
        ).fetchone()

    if result is None:
        return None

    return Result(
        user_id=result[0],
        level_id=result[1],
        duration=result[2],
        wpm=result[3],
        errors=result[4],
        accuracy=result[5],
        earned_points=result[6],
        tabs=result[7],
        timestamp=result[8],
    )

def get_user_results(user_id: str) -> list[Result]:
    with connect() as conn:
        result = conn.execute(
            """
            SELECT user_id, level_id, duration, wpm, errors, accuracy, earned_points, tabs, created_at
            FROM (
                SELECT *,
                    ROW_NUMBER() OVER (
                        PARTITION BY level_id
                        ORDER BY earned_points DESC, wpm DESC, accuracy DESC, errors ASC, duration ASC, id DESC
                    ) AS rank
                FROM level_results
                WHERE user_id = ?
                ORDER BY level_id ASC
            )
            WHERE rank = 1
            """,
            (user_id,)
        ).fetchall()

    return [
        Result(user_id=row[0],
        level_id=row[1],
        duration=row[2],
        wpm=row[3],
        errors=row[4],
        accuracy=row[5],
        earned_points=row[6],
        tabs=row[7],
        timestamp=row[8],
        ) for row in result
    ]

def get_user_total_time(user_id: str) -> str:
    with connect() as conn:
        result = conn.execute(
            """
            SELECT user_id, COALESCE(SUM(duration), 0) as total_time
            FROM level_results
            WHERE user_id = ?
            """,
            (user_id,)
        ).fetchone()

    total_seconds = result[1]

    minutes, seconds = divmod(round(total_seconds * 100), 6000)
    hours, minutes = divmod(minutes, 60)

    return f"{hours:02d}:{minutes:02d}:{seconds / 100:05.2f}"
