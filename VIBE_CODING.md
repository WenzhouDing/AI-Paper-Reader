# 🛠️ Make it your own — a beginner's guide to "vibe coding"

You don't need to know how to code to change this app. You just need to be able
to **describe what you want** — and let **Claude Code** do the typing.

This guide shows you how. No jargon, promise.

---

## What is "vibe coding"?

It's building software by *talking*. You say what you want in plain English
("add a dark mode", "let me download my chat as a Word doc"), and an AI coding
assistant makes the change for you. You stay in charge — you read what it did,
try it, and ask for tweaks.

The assistant we'll use is **Claude Code**.

---

## One-time setup: open Claude Code

The friendliest way to use Claude Code is **inside VS Code** (a free, beginner-
friendly editor). There's a short, click-by-click guide that takes you from
nothing to a working setup:

👉 **[Claude Code setup guide →](https://nf-ai-workshop.github.io/nf_conference2026/claude_setup.html)**

It covers installing VS Code, adding the Claude Code extension, and signing in.
When you're done, open this `ai_paper_reader` folder in VS Code, open Claude Code,
and just type — like chatting. Try:

> *What does this project do?*

Claude Code can read every file here and explain or change anything. When it
proposes an edit, it shows you the change before applying it.

> 💡 **Heads-up:** that guide signs you in to *Claude Code*, but the **app** also
> needs an Anthropic API key in `.env` (at the workshop, we hand you one — see
> [README Step 1](README.md)). Easiest path of all: once Claude Code is open, just
> ask it *"set up and run this app for me"* and paste in your key when it asks.

> 💡 **While you tinker:** keep the app running in a VS Code terminal
> (`uv run app.py`). After Claude Code makes a change, refresh your browser to see it.

(Prefer the terminal over VS Code? You can also install the command-line version
with `npm install -g @anthropic-ai/claude-code`, then run `claude` in this folder.)

---

## A plain-English map of the app

You rarely need to know *which* file to touch — just describe the goal and let
Claude Code find it. But here's the lay of the land:

| If you want to change… | It probably lives in… |
|------------------------|------------------------|
| **How Claude answers** (its instructions, tone, the model) | `app.py` (top section) |
| **The quick-action buttons** (Summarize, Methods, …) | `static/index.html` |
| **How the page looks** (colours, layout, fonts) | `static/style.css` |
| **How the app behaves** (loading PDFs, chatting) | `static/app.js` |

The very top of `app.py` has a friendly "knobs" section — the model, how long
answers can be, and Claude's instructions — all designed to be safe to edit.

---

## Your first exercise: build the "Export notes" button ✏️

See the dashed **"⬇ Export notes"** button in the app? It doesn't do anything yet
— **that's on purpose.** It's your turn. Open Claude Code and paste this:

> In this project, the "Export notes" button (`#export-btn` in
> `static/index.html`, handled in `static/app.js`) currently just shows an alert.
> Please make it actually work: when clicked, it should save the current chat
> conversation as a Markdown (`.md`) file that downloads to my computer. Include
> the paper's name as a title and each question and answer. Keep the code simple
> and in the same style as the rest of the file, and remove the placeholder alert.

Then refresh the app and try your new button. If it's not quite right, just tell
Claude Code what to fix ("the file is empty" / "add the date at the top").

🎓 **That's vibe coding.** You described a feature, and it got built.

---

## More ideas to try (copy, paste, tweak)

Each of these is a complete prompt — paste it into Claude Code as-is.

**Make answers shorter and use bullet points**
> Edit the system prompt in `app.py` so Claude always answers in short bullet
> points unless I ask for more detail.

**Add a dark mode**
> Add a dark-mode toggle button to the top bar in `static/index.html`, and the
> styles for it in `static/style.css`. Remember my choice for next time.

**Write for patients, not doctors**
> Add a button next to the other quick actions called "Explain simply" that asks
> Claude to explain the paper to someone with no medical background.

**Show which page an answer came from**
> Update the app so that when I highlight text, the chat also remembers which page
> number it was on, and Claude mentions the page in its answer.

**Compare two papers**
> Let me select a second paper and ask Claude to compare the two papers' methods
> and findings. Walk me through the changes step by step.

**Save my conversations**
> Right now conversations disappear when I switch papers. Save each paper's chat
> so it comes back when I reopen that paper.

---

## Tips for good results

- **Be specific about the goal, not the code.** "Make the chat text bigger" beats
  "change line 40".
- **Ask one thing at a time.** Small changes are easy to check and undo.
- **It's safe to experiment.** If something breaks, tell Claude Code
  *"undo that"* or *"that broke the app, please fix it"*. Nothing here is precious.
- **Ask it to explain.** *"What did you just change, and why?"* is a great way to
  learn.

---

## If something goes wrong

- **The app won't start / a red error in the Terminal** → copy the error, paste it
  into Claude Code, and say *"I got this error, can you fix it?"*
- **Claude says "No ANTHROPIC_API_KEY found"** → check that your `.env` file exists
  and has your key in it (see [README.md](README.md), Step 1).
- **A change made it worse** → *"undo your last change."*

Have fun. This little app is yours to break and rebuild. 🚀
