import json
import os
from pathlib import Path
from typing import Any

import fitz
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI, OpenAIError
from pydantic import BaseModel, Field

load_dotenv()

APP_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = APP_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# Groq retires model IDs periodically, so the model is configurable without a code change.
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
ADZUNA_COUNTRIES = {
    "us": "United States",
    "gb": "United Kingdom",
    "ca": "Canada",
    "au": "Australia",
    "in": "India",
    "de": "Germany",
    "fr": "France",
    "nl": "Netherlands",
    "nz": "New Zealand",
    "sg": "Singapore",
}
ADZUNA_CURRENCIES = {
    "us": "$",
    "gb": "£",
    "ca": "C$",
    "au": "A$",
    "in": "₹",
    "de": "€",
    "fr": "€",
    "nl": "€",
    "nz": "NZ$",
    "sg": "S$",
}
FAMOUS_COMPANIES = [
    "google",
    "microsoft",
    "apple",
    "amazon",
    "meta",
    "facebook",
    "netflix",
    "nvidia",
    "tesla",
    "openai",
    "anthropic",
    "adobe",
    "salesforce",
    "oracle",
    "ibm",
    "intel",
    "amd",
    "stripe",
    "airbnb",
    "uber",
    "lyft",
    "doordash",
    "linkedin",
    "snap",
    "tiktok",
    "bytedance",
    "spotify",
    "goldman sachs",
    "jpmorgan",
    "morgan stanley",
    "bank of america",
    "capital one",
    "bloomberg",
    "palantir",
    "databricks",
    "snowflake",
    "anduril",
]

MAX_RESUME_BYTES = 5 * 1024 * 1024
RESUME_CACHE = UPLOAD_DIR / ".resume_cache.json"

resume_store: dict[str, Any] = {"text": "", "filename": "", "characters": 0}


def load_resume_cache() -> None:
    # Keeping the parsed resume on disk means a backend reload does not force a re-upload.
    if not RESUME_CACHE.exists():
        return
    try:
        cached = json.loads(RESUME_CACHE.read_text())
    except (OSError, json.JSONDecodeError):
        return
    if isinstance(cached, dict) and cached.get("text"):
        resume_store.update(
            {
                "text": str(cached.get("text", "")),
                "filename": str(cached.get("filename", "")),
                "characters": int(cached.get("characters", 0)),
            }
        )


def save_resume_cache() -> None:
    try:
        RESUME_CACHE.write_text(json.dumps(resume_store))
    except OSError:
        pass


load_resume_cache()

app = FastAPI(title="AI Internship Hunter Agent API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class JobMatchRequest(BaseModel):
    title: str = Field(..., min_length=1)
    company: str = Field(default="")
    location: str = Field(default="")
    description: str = Field(..., min_length=1)
    apply_url: str | None = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1500)


class InterviewQuestionRequest(BaseModel):
    role: str = Field(default="internship", max_length=160)
    job_description: str = Field(default="", max_length=5000)


def require_env(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise HTTPException(
            status_code=500,
            detail=f"Missing required environment variable: {name}",
        )
    return value


def require_resume_text() -> str:
    resume_text = str(resume_store.get("text") or "").strip()
    if not resume_text:
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF resume before using this AI feature.",
        )
    return resume_text


def extract_pdf_text(pdf_path: Path) -> str:
    # PyMuPDF reads each page directly so the backend can analyze resumes without a database.
    try:
        document = fitz.open(pdf_path)
        page_text = [page.get_text("text") for page in document]
        document.close()
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Could not read this PDF file.") from exc

    extracted_text = "\n".join(page_text).strip()
    if not extracted_text:
        raise HTTPException(
            status_code=400,
            detail="No readable text was found in this PDF. Try uploading a text-based resume PDF.",
        )
    return extracted_text


def normalize_adzuna_job(job: dict[str, Any], country_code: str) -> dict[str, Any]:
    location = job.get("location") or {}
    company = job.get("company") or {}
    area = location.get("area") or []
    salary_min = job.get("salary_min")
    salary_max = job.get("salary_max")
    salary_display = ""
    currency_symbol = ADZUNA_CURRENCIES.get(country_code, "")

    if salary_min and salary_max:
        salary_display = f"{currency_symbol}{int(salary_min):,} - {currency_symbol}{int(salary_max):,}"
    elif salary_max:
        salary_display = f"Up to {currency_symbol}{int(salary_max):,}"
    elif salary_min:
        salary_display = f"From {currency_symbol}{int(salary_min):,}"

    return {
        "title": job.get("title") or "Untitled internship",
        "company": company.get("display_name") or "Unknown company",
        "location": location.get("display_name") or ", ".join(area) or "Location not listed",
        "description": job.get("description") or "No description provided.",
        "apply_url": job.get("redirect_url") or "",
        "salary_min": salary_min,
        "salary_max": salary_max,
        "salary_display": salary_display,
        "is_featured": False,
        "featured_reason": "",
    }


def job_priority_score(job: dict[str, Any]) -> float:
    company = str(job.get("company") or "").lower()
    title = str(job.get("title") or "").lower()
    description = str(job.get("description") or "").lower()
    salary_max = job.get("salary_max") or 0
    salary_min = job.get("salary_min") or 0
    salary_score = min(max(float(salary_max or 0), float(salary_min or 0)) / 3000, 80)
    company_score = 110 if any(name in company for name in FAMOUS_COMPANIES) else 0
    internship_score = 170 if "intern" in title or "intern" in description[:700] else 0
    early_career_score = 14 if any(term in title for term in ["student", "graduate", "junior", "entry"]) else 0

    return company_score + salary_score + internship_score + early_career_score


def mark_featured_jobs(jobs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    if not jobs:
        return jobs

    ranked_jobs = sorted(jobs, key=job_priority_score, reverse=True)
    featured_count = max(1, len(ranked_jobs) // 4)

    for index, job in enumerate(ranked_jobs):
        is_featured = index < featured_count
        job["is_featured"] = is_featured
        if is_featured:
            reasons = []
            company = str(job.get("company") or "").lower()
            if any(name in company for name in FAMOUS_COMPANIES):
                reasons.append("recognizable company")
            title = str(job.get("title") or "").lower()
            description = str(job.get("description") or "").lower()
            if "intern" in title or "intern" in description[:700]:
                reasons.append("internship role")
            if job.get("salary_display"):
                reasons.append("salary listed")
            job["featured_reason"] = "Top opportunity: " + (", ".join(reasons) if reasons else "strong match signal")

    return ranked_jobs


def get_model_client() -> OpenAI:
    # Groq exposes an OpenAI-compatible API, so the existing OpenAI SDK can call Groq models.
    return OpenAI(
        api_key=require_env("GROQ_API_KEY"),
        base_url="https://api.groq.com/openai/v1",
    )


def model_error_detail(exc: OpenAIError, action: str) -> str:
    status_code = getattr(exc, "status_code", None)
    error_code = getattr(exc, "code", None)
    message = getattr(exc, "message", None) or str(exc)

    if status_code == 404 or error_code == "model_not_found":
        return (
            f"The career assistant could not finish {action} because the configured model "
            f"'{GROQ_MODEL}' is not available on this Groq key. Set GROQ_MODEL in backend/.env to a "
            "model your key can use (see https://console.groq.com/docs/models), then restart the backend."
        )

    if status_code == 429 and error_code == "insufficient_quota":
        return (
            f"The career assistant service could not finish {action} because this API key has no available quota. "
            "Please check billing, credits, or project usage limits, then try again."
        )

    details = []
    if status_code:
        details.append(f"status {status_code}")
    if error_code:
        details.append(f"code {error_code}")

    suffix = f" ({', '.join(details)})" if details else ""
    return f"Groq API failed while {action}{suffix}: {message}"


@app.get("/")
def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "app": "AI Internship Hunter Agent",
        "groq_configured": bool(os.getenv("GROQ_API_KEY")),
        "adzuna_configured": bool(os.getenv("ADZUNA_APP_ID") and os.getenv("ADZUNA_APP_KEY")),
        "resume_loaded": bool(resume_store.get("text")),
    }


@app.get("/resume-status")
def resume_status(include_text: bool = Query(default=False)) -> dict[str, Any]:
    # The frontend asks for this on load so it can show real resume state after a refresh.
    # include_text returns the parsed text so the client can run local skill detection.
    status: dict[str, Any] = {
        "has_resume": bool(resume_store.get("text")),
        "filename": resume_store.get("filename") or "",
        "characters": int(resume_store.get("characters") or 0),
    }
    if include_text:
        status["text"] = str(resume_store.get("text") or "")
    return status


@app.delete("/resume")
def clear_resume() -> dict[str, Any]:
    resume_store.update({"text": "", "filename": "", "characters": 0})
    RESUME_CACHE.unlink(missing_ok=True)
    return resume_status()


@app.post("/upload-resume")
async def upload_resume(file: UploadFile = File(...)) -> dict[str, Any]:
    filename = file.filename or ""
    if file.content_type != "application/pdf" and not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF resumes are supported.")

    safe_filename = Path(filename).name or "resume.pdf"
    saved_path = UPLOAD_DIR / safe_filename

    # Stream in chunks and stop early so an oversized upload cannot exhaust memory or disk.
    written = 0
    try:
        with saved_path.open("wb") as buffer:
            while chunk := await file.read(1024 * 1024):
                written += len(chunk)
                if written > MAX_RESUME_BYTES:
                    buffer.close()
                    saved_path.unlink(missing_ok=True)
                    raise HTTPException(
                        status_code=413,
                        detail="Resume is larger than 5 MB. Please upload a smaller PDF.",
                    )
                buffer.write(chunk)
    finally:
        await file.close()

    resume_text = extract_pdf_text(saved_path)
    resume_store.update(
        {"text": resume_text, "filename": safe_filename, "characters": len(resume_text)}
    )
    save_resume_cache()

    return {
        "message": "Resume uploaded and parsed successfully.",
        "filename": safe_filename,
        "characters_extracted": len(resume_text),
    }


@app.get("/search-jobs")
async def search_jobs(
    query: str = Query(..., min_length=1),
    location: str = Query(default="", max_length=120),
    country: str = Query(default="us", min_length=2, max_length=2),
    max_results: int = Query(default=50, ge=10, le=100),
) -> dict[str, Any]:
    app_id = require_env("ADZUNA_APP_ID")
    app_key = require_env("ADZUNA_APP_KEY")
    search_term = query.strip()
    country_code = country.lower()
    if country_code not in ADZUNA_COUNTRIES:
        supported = ", ".join(ADZUNA_COUNTRIES.values())
        raise HTTPException(status_code=400, detail=f"Unsupported country selected. Supported countries: {supported}.")

    search_terms = [search_term]
    if "intern" not in search_term.lower():
        search_terms.append(f"{search_term} intern")
    results_per_page = 50
    pages_to_fetch = max(1, min(4, (max_results + results_per_page - 1) // results_per_page))

    # Adzuna is the source for job listings; multiple pages give students a broader result set.
    jobs_by_key: dict[str, dict[str, Any]] = {}
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            for term in search_terms:
                for page in range(1, pages_to_fetch + 1):
                    params = {
                        "app_id": app_id,
                        "app_key": app_key,
                        "what": term,
                        "where": location,
                        "results_per_page": results_per_page,
                        "sort_by": "date",
                        "content-type": "application/json",
                    }
                    url = f"https://api.adzuna.com/v1/api/jobs/{country_code}/search/{page}"
                    response = await client.get(url, params=params)
                    response.raise_for_status()

                    data = response.json()
                    for job in data.get("results", []):
                        normalized_job = normalize_adzuna_job(job, country_code)
                        dedupe_key = normalized_job["apply_url"] or (
                            f"{normalized_job['title']}|{normalized_job['company']}|{normalized_job['location']}"
                        )
                        jobs_by_key[dedupe_key] = normalized_job
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=exc.response.status_code,
            detail="Adzuna API returned an error while searching jobs.",
        ) from exc
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=502,
            detail="Could not reach Adzuna API. Please try again later.",
        ) from exc

    ranked_jobs = sorted(list(jobs_by_key.values()), key=job_priority_score, reverse=True)[:max_results]
    jobs = mark_featured_jobs(ranked_jobs)
    return {
        "count": len(jobs),
        "jobs": jobs,
        "max_results": max_results,
        "country": country_code,
        "country_name": ADZUNA_COUNTRIES[country_code],
    }


@app.post("/match-job")
async def match_job(payload: JobMatchRequest) -> dict[str, Any]:
    resume_text = require_resume_text()
    client = get_model_client()

    prompt = f"""
Compare this student's resume to the internship below. Return only valid JSON with these keys:
match_score, matched_skills, missing_skills, good_fit_summary, resume_improvement_suggestions.

match_score must be an integer from 0 to 100.
matched_skills, missing_skills, and resume_improvement_suggestions must be arrays of strings.

Resume:
{resume_text[:12000]}

Internship:
Title: {payload.title}
Company: {payload.company}
Location: {payload.location}
Description: {payload.description[:8000]}
"""

    # Groq performs the real resume-to-role analysis using the configured API key.
    try:
        completion = client.chat.completions.create(
            model=GROQ_MODEL,
            response_format={"type": "json_object"},
            messages=[
                {
                    "role": "system",
                    "content": "You are a precise career advisor for students applying to internships.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.2,
        )
    except OpenAIError as exc:
        raise HTTPException(
            status_code=502,
            detail=model_error_detail(exc, "analyzing this job match"),
        ) from exc

    raw_content = completion.choices[0].message.content or "{}"
    try:
        analysis = json.loads(raw_content)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=502,
            detail="Groq returned an invalid analysis format.",
        ) from exc

    return {"analysis": analysis}


@app.post("/generate-cover-letter")
async def generate_cover_letter(payload: JobMatchRequest) -> dict[str, str]:
    resume_text = require_resume_text()
    client = get_model_client()

    prompt = f"""
Write a short professional cover letter under 250 words for this internship.
Use specific evidence from the resume. Do not invent experience.

Resume:
{resume_text[:12000]}

Internship:
Title: {payload.title}
Company: {payload.company}
Location: {payload.location}
Description: {payload.description[:8000]}
"""

    # Groq generates a concise application-ready cover letter draft.
    try:
        completion = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": "You write concise, polished internship cover letters for students.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.4,
            max_tokens=420,
        )
    except OpenAIError as exc:
        raise HTTPException(
            status_code=502,
            detail=model_error_detail(exc, "generating the cover letter"),
        ) from exc

    cover_letter = completion.choices[0].message.content or ""
    return {"cover_letter": cover_letter.strip()}


@app.post("/chat")
async def chat_with_advisor(payload: ChatRequest) -> dict[str, str]:
    client = get_model_client()
    resume_text = str(resume_store.get("text") or "").strip()
    resume_context = (
        f"Resume context, if useful:\n{resume_text[:7000]}"
        if resume_text
        else "No resume has been uploaded yet."
    )

    # The chatbot stays focused on internship search strategy, resumes, and student applications.
    try:
        completion = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are an encouraging AI career coach for students. Answer only questions "
                        "about internships, resumes, cover letters, interview preparation, job search "
                        "strategy, portfolios, networking, and early-career applications. Keep answers "
                        "practical, concise, and student-friendly. Reply in short paragraphs and "
                        "bullet lists only. Never use markdown tables, headings, or horizontal rules, "
                        "because the client renders plain prose."
                    ),
                },
                {"role": "user", "content": f"{resume_context}\n\nStudent question: {payload.message}"},
            ],
            temperature=0.35,
            max_tokens=500,
        )
    except OpenAIError as exc:
        raise HTTPException(
            status_code=502,
            detail=model_error_detail(exc, "answering the chatbot question"),
        ) from exc

    answer = completion.choices[0].message.content or ""
    return {"answer": answer.strip()}


@app.post("/interview-questions")
async def generate_interview_questions(payload: InterviewQuestionRequest) -> dict[str, Any]:
    resume_text = require_resume_text()
    client = get_model_client()
    role = payload.role.strip() or "internship"

    prompt = f"""
Create 8 personalized internship interview practice questions for this student.
Use the resume context and target role. Include a mix of behavioral, project, technical/domain,
and motivation questions. Return only valid JSON with one key: questions.
questions must be an array of objects with keys question and reference_answer.
reference_answer should be a concise 2-4 sentence sample answer outline that a student can adapt.

Target role:
{role}

Optional job description:
{payload.job_description[:5000]}

Resume:
{resume_text[:10000]}
"""

    try:
        completion = client.chat.completions.create(
            model=GROQ_MODEL,
            response_format={"type": "json_object"},
            messages=[
                {
                    "role": "system",
                    "content": "You create practical internship interview prep questions for students.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.35,
        )
    except OpenAIError as exc:
        raise HTTPException(
            status_code=502,
            detail=model_error_detail(exc, "generating interview questions"),
        ) from exc

    raw_content = completion.choices[0].message.content or "{}"
    try:
        data = json.loads(raw_content)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=502,
            detail="The career assistant service returned interview questions in an invalid format.",
        ) from exc

    questions = data.get("questions")
    if not isinstance(questions, list):
        raise HTTPException(
            status_code=502,
            detail="The career assistant service did not return an interview question list.",
        )

    formatted_questions = []
    for item in questions[:8]:
        if isinstance(item, dict):
            formatted_questions.append(
                {
                    "question": str(item.get("question") or ""),
                    "reference_answer": str(item.get("reference_answer") or ""),
                }
            )
        else:
            formatted_questions.append({"question": str(item), "reference_answer": ""})

    return {"questions": formatted_questions}
