"""Short-lived storage for completed SuSo Shield analysis responses."""

from __future__ import annotations

import argparse
import json
import logging
import os
import re
import sqlite3
import sys
import threading
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Callable

from app.schemas import AnalysisResponse


logger = logging.getLogger(__name__)
_ID_PATTERN = re.compile(r"^[A-Za-z0-9]{1,64}$")
_DEFAULT_RETENTION_HOURS = 24
_DEFAULT_MAX_ROWS = 500
_SCHEMA_VERSION = 1


def _positive_env_int(name: str, default: int, minimum: int, maximum: int | None = None) -> int:
    try:
        value = int(os.environ.get(name, str(default)))
    except (TypeError, ValueError):
        return default
    if value < minimum or (maximum is not None and value > maximum):
        return default
    return value


def _default_db_path() -> Path:
    configured = os.environ.get("ANALYSIS_DB_PATH")
    if configured:
        return Path(configured).expanduser()
    return Path(__file__).resolve().parents[1] / "data" / "analyses.db"


class AnalysisStore:
    """SQLite-backed report store that falls back to an expiring memory cache."""

    def __init__(
        self,
        path: str | os.PathLike[str] | None = None,
        time_fn: Callable[[], float] = time.time,
        retention_hours: int | None = None,
        max_rows: int | None = None,
    ) -> None:
        self._path = Path(path) if path is not None else _default_db_path()
        self._time = time_fn
        self._retention_hours = (
            retention_hours if retention_hours is not None and 1 <= retention_hours <= 720
            else _positive_env_int("ANALYSIS_RETENTION_HOURS", _DEFAULT_RETENTION_HOURS, 1, 720)
        )
        self._max_rows = (
            max_rows if max_rows is not None and max_rows >= 1
            else _positive_env_int("ANALYSIS_MAX_ROWS", _DEFAULT_MAX_ROWS, 1)
        )
        self._lock = threading.RLock()
        self._memory: dict[str, tuple[str, int, int]] = {}
        self._mode = "persistent"
        try:
            self._initialize()
            logger.info("analysis store ready")
        except Exception:
            self._mode = "memory"
            logger.warning("analysis store unavailable, using in-memory fallback")

    @property
    def retention_hours(self) -> int:
        return self._retention_hours

    @property
    def mode(self) -> str:
        return self._mode

    def _connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(str(self._path), timeout=5)
        connection.row_factory = sqlite3.Row
        return connection

    @contextmanager
    def _connection(self):
        connection = self._connect()
        try:
            with connection:
                yield connection
        finally:
            connection.close()

    def _initialize(self) -> None:
        self._path.parent.mkdir(parents=True, exist_ok=True)
        try:
            os.chmod(self._path.parent, 0o700)
        except OSError:
            pass
        with self._connection() as connection:
            try:
                connection.execute("PRAGMA journal_mode=WAL")
            except sqlite3.DatabaseError:
                pass
            connection.execute(
                "CREATE TABLE IF NOT EXISTS analyses ("
                "analysis_id TEXT PRIMARY KEY, payload TEXT NOT NULL, "
                "created_epoch INTEGER NOT NULL, expires_epoch INTEGER NOT NULL)"
            )
            connection.execute(
                "CREATE INDEX IF NOT EXISTS analyses_expires_epoch_idx "
                "ON analyses(expires_epoch)"
            )
            connection.execute(f"PRAGMA user_version={_SCHEMA_VERSION}")
        try:
            os.chmod(self._path, 0o600)
        except OSError:
            pass

    def _switch_to_memory(self) -> None:
        if self._mode != "memory":
            self._mode = "memory"
            logger.warning("analysis store unavailable, using in-memory fallback")

    def _memory_purge(self, now: int) -> int:
        expired = [key for key, (_, _, expiry) in self._memory.items() if expiry <= now]
        for key in expired:
            del self._memory[key]
        return len(expired)

    def _memory_enforce_cap(self) -> None:
        if len(self._memory) <= self._max_rows:
            return
        oldest = sorted(self._memory.items(), key=lambda item: (item[1][1], item[0]))
        for analysis_id, _ in oldest[: len(self._memory) - self._max_rows]:
            del self._memory[analysis_id]

    def put(self, response: AnalysisResponse) -> None:
        payload = response.model_dump_json()
        now = int(self._time())
        expiry = now + self._retention_hours * 3600
        with self._lock:
            if self._mode == "memory":
                self._memory[response.analysis_id] = (payload, now, expiry)
                self._memory_purge(now)
                self._memory_enforce_cap()
                return
            try:
                with self._connection() as connection:
                    connection.execute(
                        "INSERT INTO analyses(analysis_id,payload,created_epoch,expires_epoch) "
                        "VALUES(?,?,?,?) ON CONFLICT(analysis_id) DO UPDATE SET "
                        "payload=excluded.payload, created_epoch=excluded.created_epoch, "
                        "expires_epoch=excluded.expires_epoch",
                        (response.analysis_id, payload, now, expiry),
                    )
                    connection.execute("DELETE FROM analyses WHERE expires_epoch <= ?", (now,))
                    connection.execute(
                        "DELETE FROM analyses WHERE analysis_id IN ("
                        "SELECT analysis_id FROM analyses ORDER BY created_epoch ASC, analysis_id ASC "
                        "LIMIT MAX((SELECT COUNT(*) FROM analyses) - ?, 0))",
                        (self._max_rows,),
                    )
            except Exception:
                self._switch_to_memory()
                self._memory[response.analysis_id] = (payload, now, expiry)
                self._memory_purge(now)
                self._memory_enforce_cap()

    def get(self, analysis_id: str) -> AnalysisResponse | None:
        if not isinstance(analysis_id, str) or not _ID_PATTERN.fullmatch(analysis_id):
            return None
        now = int(self._time())
        with self._lock:
            if self._mode == "memory":
                self._memory_purge(now)
                entry = self._memory.get(analysis_id)
                if entry is None:
                    return None
                try:
                    return AnalysisResponse.model_validate_json(entry[0])
                except Exception:
                    self._memory.pop(analysis_id, None)
                    return None
            try:
                with self._connection() as connection:
                    row = connection.execute(
                        "SELECT payload, expires_epoch FROM analyses WHERE analysis_id = ?",
                        (analysis_id,),
                    ).fetchone()
                    if row is None:
                        return None
                    if row["expires_epoch"] <= now:
                        connection.execute("DELETE FROM analyses WHERE analysis_id = ?", (analysis_id,))
                        return None
                    try:
                        return AnalysisResponse.model_validate_json(row["payload"])
                    except Exception:
                        connection.execute("DELETE FROM analyses WHERE analysis_id = ?", (analysis_id,))
                        return None
            except Exception:
                self._switch_to_memory()
                self._memory_purge(now)
                entry = self._memory.get(analysis_id)
                if entry is None:
                    return None
                try:
                    return AnalysisResponse.model_validate_json(entry[0])
                except Exception:
                    self._memory.pop(analysis_id, None)
                    return None

    def purge_expired(self) -> int:
        now = int(self._time())
        with self._lock:
            if self._mode == "memory":
                count = self._memory_purge(now)
            else:
                try:
                    with self._connection() as connection:
                        cursor = connection.execute("DELETE FROM analyses WHERE expires_epoch <= ?", (now,))
                        count = max(cursor.rowcount, 0)
                except Exception:
                    self._switch_to_memory()
                    count = self._memory_purge(now)
        logger.info("purged %d expired", count)
        return count

    def count(self) -> int:
        now = int(self._time())
        with self._lock:
            if self._mode == "memory":
                self._memory_purge(now)
                return len(self._memory)
            try:
                with self._connection() as connection:
                    connection.execute("DELETE FROM analyses WHERE expires_epoch <= ?", (now,))
                    row = connection.execute("SELECT COUNT(*) FROM analyses").fetchone()
                    return int(row[0])
            except Exception:
                self._switch_to_memory()
                self._memory_purge(now)
                return len(self._memory)

    def purge_all(self) -> int:
        with self._lock:
            if self._mode == "memory":
                count = len(self._memory)
                self._memory.clear()
                return count
            try:
                with self._connection() as connection:
                    cursor = connection.execute("DELETE FROM analyses")
                    return max(cursor.rowcount, 0)
            except Exception:
                self._switch_to_memory()
                count = len(self._memory)
                self._memory.clear()
                return count

    def close(self) -> None:
        """Compatibility method; operations use short-lived connections."""


_store: AnalysisStore | None = None
_store_lock = threading.Lock()


def get_store() -> AnalysisStore:
    global _store
    if _store is None:
        with _store_lock:
            if _store is None:
                _store = AnalysisStore()
    return _store


def set_store(store: AnalysisStore | None) -> None:
    """Inject a store for tests or reset the lazy singleton with ``None``."""
    global _store
    with _store_lock:
        _store = store


def reset_store(path: str | os.PathLike[str] | None = None, time_fn: Callable[[], float] = time.time) -> AnalysisStore:
    """Replace the singleton, optionally using a temporary database path."""
    store = AnalysisStore(path=path, time_fn=time_fn)
    set_store(store)
    return store


def _main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Maintain the local analysis report store.")
    actions = parser.add_mutually_exclusive_group(required=True)
    actions.add_argument("--purge-expired", action="store_true")
    actions.add_argument("--purge-all", action="store_true")
    actions.add_argument("--stats", action="store_true")
    args = parser.parse_args(argv)
    store = get_store()
    if args.purge_expired:
        print(store.purge_expired())
    elif args.purge_all:
        if input("Type YES to delete all stored analyses: ") != "YES":
            print("Cancelled")
            return 1
        print(store.purge_all())
    else:
        print(json.dumps({"count": store.count(), "mode": store.mode, "retention_hours": store.retention_hours}))
    store.close()
    return 0


if __name__ == "__main__":
    sys.exit(_main())
