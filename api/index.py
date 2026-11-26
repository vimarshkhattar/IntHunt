"""
Vercel serverless entrypoint.

Vercel looks for an ASGI app named `app` in files under `api/`. The application
itself lives in `backend/main.py` so local development keeps working unchanged.

Depending on how the platform rewrites the request, the function may receive
either "/api/search-jobs" or "/search-jobs". The middleware below strips a
leading "/api" when present, so the backend's own routes match either way.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from main import app as backend_app  # noqa: E402


class StripApiPrefix:
    """ASGI middleware removing a leading /api so routing is prefix-agnostic."""

    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http":
            path = scope.get("path", "")
            if path == "/api":
                scope = {**scope, "path": "/", "raw_path": b"/"}
            elif path.startswith("/api/"):
                stripped = path[4:] or "/"
                scope = {**scope, "path": stripped, "raw_path": stripped.encode()}
        await self.inner(scope, receive, send)


app = StripApiPrefix(backend_app)

__all__ = ["app"]
