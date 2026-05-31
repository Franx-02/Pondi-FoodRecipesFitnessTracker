import sqlite3
from datetime import date, datetime, timedelta
from typing import Optional
import os

DB_PATH = os.getenv("DB_PATH", "sports_tracker.db")


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS activities (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id     TEXT NOT NULL,
                date        TEXT NOT NULL,
                sport_type  TEXT NOT NULL,
                description TEXT,
                created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_user_date ON activities(user_id, date)"
        )
        conn.commit()


def add_activity(
    user_id: str,
    activity_date: str,
    sport_type: str,
    description: Optional[str] = None,
) -> int:
    with get_connection() as conn:
        cursor = conn.execute(
            "INSERT INTO activities (user_id, date, sport_type, description) VALUES (?, ?, ?, ?)",
            (user_id, activity_date, sport_type, description),
        )
        conn.commit()
        return cursor.lastrowid


def _month_range(year: int, month: int) -> tuple[str, str]:
    start = f"{year:04d}-{month:02d}-01"
    if month == 12:
        end = f"{year + 1:04d}-01-01"
    else:
        end = f"{year:04d}-{month + 1:02d}-01"
    return start, end


def get_activities_for_month(user_id: str, year: int, month: int) -> list:
    start, end = _month_range(year, month)
    with get_connection() as conn:
        return conn.execute(
            "SELECT * FROM activities WHERE user_id=? AND date>=? AND date<? ORDER BY date, id",
            (user_id, start, end),
        ).fetchall()


def get_activities_for_day(user_id: str, activity_date: str) -> list:
    with get_connection() as conn:
        return conn.execute(
            "SELECT * FROM activities WHERE user_id=? AND date=? ORDER BY id",
            (user_id, activity_date),
        ).fetchall()


def delete_activity(activity_id: int, user_id: str) -> bool:
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM activities WHERE id=? AND user_id=?",
            (activity_id, user_id),
        )
        conn.commit()
        return cursor.rowcount > 0


def get_monthly_stats(user_id: str, year: int, month: int) -> dict:
    start, end = _month_range(year, month)
    with get_connection() as conn:
        total = conn.execute(
            "SELECT COUNT(*) FROM activities WHERE user_id=? AND date>=? AND date<?",
            (user_id, start, end),
        ).fetchone()[0]

        active_days = conn.execute(
            "SELECT COUNT(DISTINCT date) FROM activities WHERE user_id=? AND date>=? AND date<?",
            (user_id, start, end),
        ).fetchone()[0]

        sport_counts = conn.execute(
            """SELECT sport_type, COUNT(*) as cnt FROM activities
               WHERE user_id=? AND date>=? AND date<?
               GROUP BY sport_type ORDER BY cnt DESC LIMIT 5""",
            (user_id, start, end),
        ).fetchall()

        busiest = conn.execute(
            """SELECT date, COUNT(*) as cnt FROM activities
               WHERE user_id=? AND date>=? AND date<?
               GROUP BY date ORDER BY cnt DESC LIMIT 1""",
            (user_id, start, end),
        ).fetchone()

    return {
        "total": total,
        "active_days": active_days,
        "sport_counts": [(r["sport_type"], r["cnt"]) for r in sport_counts],
        "busiest_day": dict(busiest) if busiest else None,
    }


def get_all_time_stats(user_id: str) -> dict:
    with get_connection() as conn:
        total = conn.execute(
            "SELECT COUNT(*) FROM activities WHERE user_id=?", (user_id,)
        ).fetchone()[0]

        sport_counts = conn.execute(
            """SELECT sport_type, COUNT(*) as cnt FROM activities
               WHERE user_id=? GROUP BY sport_type ORDER BY cnt DESC LIMIT 5""",
            (user_id,),
        ).fetchall()

        first = conn.execute(
            "SELECT date FROM activities WHERE user_id=? ORDER BY date ASC LIMIT 1",
            (user_id,),
        ).fetchone()

    return {
        "total": total,
        "sport_counts": [(r["sport_type"], r["cnt"]) for r in sport_counts],
        "first_date": first["date"] if first else None,
    }


def get_streak(user_id: str) -> int:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT DISTINCT date FROM activities WHERE user_id=? ORDER BY date DESC",
            (user_id,),
        ).fetchall()

    if not rows:
        return 0

    date_set = {datetime.strptime(r["date"], "%Y-%m-%d").date() for r in rows}
    today = date.today()
    streak = 0

    for delta in range(len(date_set) + 1):
        if (today - timedelta(days=delta)) in date_set:
            streak += 1
        else:
            break

    return streak
