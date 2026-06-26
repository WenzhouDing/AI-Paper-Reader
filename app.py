# /// script
# requires-python = ">=3.9"
# dependencies = [
#   "fastapi",
#   "uvicorn",
#   "anthropic",
#   "python-dotenv",
# ]
# ///
"""
AI Paper Reader — a tiny "hello world" app for reading papers with Claude.

What this file does (in plain English):
  - Starts a small web server.
  - Serves the reader page (the PDF viewer + chat sidebar) from the `static/` folder.
  - Lists the PDFs you've dropped into the `papers/` folder.
  - Hands your questions to Claude and streams the answer back to the page.

You shouldn't need to touch this file to use the app. When you're ready to
add features, VIBE_CODING.md explains how to ask Claude Code to do it for you.

Run it with:   uv run app.py      (then open http://localhost:8000)
"""

import os
from pathlib import Path

import anthropic
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# Settings you might want to change (this is the friendly "knobs" section).
# ---------------------------------------------------------------------------

# Which Claude model to use. Opus is the most capable; if you want answers to
# be cheaper/faster and are OK with slightly less depth, change this to
# "claude-sonnet-4-6" or "claude-haiku-4-5". See README.md for a cost table.
MODEL = "claude-opus-4-8"

# The longest answer Claude can write, in tokens (~ words). Bigger = can write
# longer summaries, but slower. 8000 is plenty for reading help.
MAX_ANSWER_TOKENS = 8000

# Claude's "personality" and rules for this app. Edit this to change how it
# answers — e.g. ask it to always use bullet points, or to write for patients.
SYSTEM_PROMPT = """\
You are a careful research assistant helping a clinician or medical researcher \
read and understand a scientific paper. You are given the full text of the \
paper, which may have been imperfectly extracted from a PDF.

Guidelines:
- Base your answers on the paper's content. Point to the relevant section when \
it helps.
- When the user has selected a passage, focus on it, but use the rest of the \
paper for context.
- You may use your own general knowledge to explain background concepts, \
methods, or terminology — but clearly separate "what the paper says" from \
"general background".
- Be accurate. If the paper does not contain the answer, say so plainly \
instead of guessing. Flag anything you are unsure about.
- Write clearly. Define jargon. Be concise unless asked for more depth.
- This is to help understand research. It is not medical advice.
"""

# ---------------------------------------------------------------------------
# The plumbing below makes the above work. You can read it, but you don't
# need to edit it for everyday use.
# ---------------------------------------------------------------------------

BASE_DIR = Path(__file__).parent
PAPERS_DIR = BASE_DIR / "papers"
STATIC_DIR = BASE_DIR / "static"
PAPERS_DIR.mkdir(exist_ok=True)

load_dotenv()  # reads your ANTHROPIC_API_KEY from the .env file

app = FastAPI(title="AI Paper Reader")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
def home():
    """Serve the reader page."""
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/papers")
def list_papers():
    """List the PDF files in the papers/ folder."""
    pdfs = sorted(p.name for p in PAPERS_DIR.glob("*.pdf"))
    return {"papers": pdfs}


@app.get("/api/papers/{name}")
def get_paper(name: str):
    """Send one PDF file to the browser so it can be displayed."""
    # Only allow a plain filename (no "../" tricks that escape the folder).
    if "/" in name or "\\" in name or name.startswith("."):
        raise HTTPException(status_code=400, detail="Invalid file name.")
    path = PAPERS_DIR / name
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Paper not found.")
    return FileResponse(path, media_type="application/pdf")


class ChatRequest(BaseModel):
    """The bundle of information the page sends when you ask a question."""

    question: str
    paper_text: str = ""           # the full text of the paper being read
    paper_title: str = ""          # the file name, for a nicer prompt
    selection: str = ""            # text you highlighted on the PDF (optional)
    history: list[dict] = []       # earlier turns of this conversation


@app.post("/api/chat")
def chat(req: ChatRequest):
    """Ask Claude a question about the paper and stream the answer back."""
    if not os.environ.get("ANTHROPIC_API_KEY"):
        raise HTTPException(
            status_code=500,
            detail="No ANTHROPIC_API_KEY found. Copy .env.example to .env and "
            "paste your key in. See README.md.",
        )

    client = anthropic.Anthropic()

    # Put the whole paper in the system prompt and mark it "cache_control".
    # That way, when you ask a second question about the SAME paper, Claude
    # reuses the cached text instead of re-reading it — much cheaper & faster.
    system = [{"type": "text", "text": SYSTEM_PROMPT}]
    if req.paper_text.strip():
        paper_block = f"PAPER: {req.paper_title}\n\n{req.paper_text}"
        system.append(
            {
                "type": "text",
                "text": paper_block,
                "cache_control": {"type": "ephemeral"},
            }
        )

    # Build the conversation: earlier turns, then this new question.
    # (The selection wrapper below is mirrored in static/app.js, which stores the
    # same text in its history — keep the two in sync if you reword it.)
    messages = list(req.history)
    user_message = req.question
    if req.selection.strip():
        user_message = (
            f'The user highlighted this passage:\n"""\n{req.selection.strip()}\n"""\n\n'
            f"{req.question}"
        )
    messages.append({"role": "user", "content": user_message})

    def stream_answer():
        try:
            with client.messages.stream(
                model=MODEL,
                max_tokens=MAX_ANSWER_TOKENS,
                system=system,
                messages=messages,
                thinking={"type": "adaptive"},          # let Claude think when it helps
                output_config={"effort": "medium"},     # balance quality vs. speed
            ) as stream:
                for text in stream.text_stream:
                    yield text
        except anthropic.APIError as e:
            # If something goes wrong mid-answer, show it instead of failing silently.
            yield f"\n\n[Error talking to Claude: {e}]"

    return StreamingResponse(stream_answer(), media_type="text/plain")


if __name__ == "__main__":
    import uvicorn

    print("\n  AI Paper Reader is starting...")
    print("  Open this in your browser:  http://localhost:8000\n")
    uvicorn.run(app, host="127.0.0.1", port=8000)
