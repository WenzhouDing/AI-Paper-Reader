# 📄 AI Paper Reader

A tiny app for reading research papers with **Claude** sitting beside you.

- **Left:** your papers (any PDFs you drop into the `papers/` folder)
- **Middle:** the PDF — read it like any PDF reader, and **highlight text** to ask about it
- **Right:** a chat with Claude that has read the *whole* paper and can summarize it,
  explain the methods, pull out the key results, or fill in background you're missing

It's a **"hello world"** project: small, friendly, and made to be tinkered with.
If you've never coded before, that's the point — see
[VIBE_CODING.md](VIBE_CODING.md) to learn how to add your own features just by
*asking Claude Code in plain English*.

![AI Paper Reader — papers list on the left, the PDF in the middle, and a Claude chat sidebar on the right](assets/screenshot.png)

---

## Get it running (about 5 minutes)

You'll do this once.

> ### 🪄 The easiest way: let Claude set it up for you
> You don't have to follow any of the steps below by hand. Set up **Claude Code in
> VS Code** with this beginner guide →
> [nf-ai-workshop setup](https://nf-ai-workshop.github.io/nf_conference2026/claude_setup.html),
> then open this folder and just say:
>
> > *"Set up and run this app for me, and tell me whatever you need from me."*
>
> It'll get your key into place, install what's needed, and launch the app —
> explaining each step as it goes. Prefer to do it yourself? The manual steps are
> right below. 👇

### Step 1 — Put your Anthropic API key into the app
This key is the "password" that lets the app talk to Claude.
1. Get a key: **at the workshop, we'll hand you one.** (On your own? Create one at
   <https://console.anthropic.com/settings/keys>.)
2. In this folder, make a copy of `.env.example` and name it `.env`.
3. Open `.env`, paste your key after the `=` sign, and save the file.

### Step 2 — Install `uv` (a tool that runs the app)
`uv` handles all the Python setup for you. Paste this into the Terminal:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```
(Already have it, or prefer plain `pip`? See [Other ways to run](#other-ways-to-run).)

### Step 3 — Start the app
From this folder, run:

```bash
uv run app.py
```

The first run takes a moment while it downloads what it needs. When you see
`http://localhost:8000`, open that link in your browser. 🎉

A **sample paper is already loaded** (an open-access neurofibromatosis review) so
you can try it immediately.

---

## Using it

- **Click a paper** on the left to open it.
- **Type a question** on the right, or tap a quick button:
  **Summarize · Key results · Methods · Limitations · Background**.
- **Highlight text on the PDF**, then ask about it — the highlighted passage is
  sent along with your question (great for "what does this figure/number mean?").
- **Add your own papers** by dropping `.pdf` files into the `papers/` folder, then
  refresh the page.

---

## A note on cost

Each question sends the whole paper to Claude so its answers are accurate. To keep
this cheap, the app **caches** the paper, so your 2nd, 3rd, … questions about the
*same* paper cost very little.

Want it cheaper still? Open `app.py`, find the line near the top that says
`MODEL = "claude-opus-4-8"`, and switch the model:

| Model | Set `MODEL =` | Roughly | Best for |
|-------|---------------|---------|----------|
| Opus (default) | `"claude-opus-4-8"` | most capable | careful reading of dense papers |
| Sonnet | `"claude-sonnet-4-6"` | ~60% the cost | everyday summarizing & Q&A |
| Haiku | `"claude-haiku-4-5"` | cheapest & fastest | quick skims |

---

## Other ways to run

Prefer plain Python + `pip`? (Python 3.9+ required.)

```bash
pip install -r requirements.txt
python app.py
```

---

## What's in this project

| File / folder | What it's for |
|---------------|---------------|
| `app.py` | The server. Talks to Claude and serves the page. |
| `static/index.html` | The page layout (file list, PDF, chat). |
| `static/app.js` | The browser logic (loading PDFs, selecting text, chatting). |
| `static/style.css` | How it looks. |
| `papers/` | Drop your PDFs here. |
| `.env.example` | A template — copy it to `.env` and add your key. |
| `.env` | Your secret API key (you create this; it's never shared). |
| `requirements.txt` | Package list (only for the plain-`pip` way of running). |
| [VIBE_CODING.md](VIBE_CODING.md) | **Start here to add your own features.** |

---

## Credits

The bundled sample paper is **"Neurofibromatosis Type 1: Genetic Mechanisms and
Advances in Therapeutic Innovation"** (Lu et al., *Cancers* 2025; 17:3788,
[doi:10.3390/cancers17233788](https://doi.org/10.3390/cancers17233788)) — reproduced
unmodified under the [Creative Commons Attribution 4.0 (CC BY)](https://creativecommons.org/licenses/by/4.0/) license.

---

*This is a demo, not a medical device. Claude can be wrong — double-check anything
important against the paper itself.*
