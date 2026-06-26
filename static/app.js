/* ===========================================================================
   AI Paper Reader — browser logic.

   Three jobs:
     1. Show the list of papers and load one into the PDF viewer.
     2. Let you select text on the PDF (we capture it as context).
     3. Send your questions to Claude and stream the answer into the chat.

   It's organised top-to-bottom in that order. Comments explain the "why".
   =========================================================================== */

// Tell PDF.js where its background worker lives (same version as in index.html).
pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

// Everything the app needs to remember while it's running.
const state = {
  paperTitle: "",   // file name of the open paper
  paperText: "",    // full text extracted from the PDF (sent to Claude)
  selection: "",    // text you highlighted on the PDF
  history: [],      // the conversation so far: [{role, content}, ...]
  busy: false,      // true while Claude is answering (stops double-sends)
  loadId: null,     // identifies the current paper-load (cancels stale ones)
};

// Grab the page elements we'll use.
const els = {
  paperItems: document.getElementById("paper-items"),
  pdfPages: document.getElementById("pdf-pages"),
  messages: document.getElementById("messages"),
  form: document.getElementById("chat-form"),
  input: document.getElementById("chat-input"),
  sendBtn: document.getElementById("send-btn"),
  selectionChip: document.getElementById("selection-chip"),
  selectionText: document.getElementById("selection-text"),
};

// ---------------------------------------------------------------------------
// 1. Paper list
// ---------------------------------------------------------------------------

async function loadPaperList() {
  const res = await fetch("/api/papers");
  const { papers } = await res.json();
  els.paperItems.innerHTML = "";

  if (papers.length === 0) {
    els.paperItems.innerHTML =
      '<li class="empty">No papers yet. Add PDFs to the papers/ folder, then refresh.</li>';
    return;
  }

  for (const name of papers) {
    const li = document.createElement("li");
    li.textContent = name.replace(/\.pdf$/i, ""); // hide the ".pdf"
    li.title = name;
    li.onclick = () => openPaper(name, li);
    els.paperItems.appendChild(li);
  }
}

// ---------------------------------------------------------------------------
// 2. Open & render a PDF
// ---------------------------------------------------------------------------

async function openPaper(name, li) {
  // Highlight the chosen paper in the list.
  document.querySelectorAll("#paper-items li").forEach((x) => x.classList.remove("active"));
  if (li) li.classList.add("active");

  // Reset state for the new paper. loadId lets us stop quietly if you click a
  // different paper before this one has finished loading.
  const loadId = (state.loadId = Symbol());
  state.paperTitle = name;
  state.paperText = "";
  state.history = [];
  clearSelection();
  els.messages.innerHTML = '<div class="welcome">Loading paper…</div>';
  els.pdfPages.innerHTML = '<div class="placeholder">Loading…</div>';

  const pdf = await pdfjsLib.getDocument(`/api/papers/${encodeURIComponent(name)}`).promise;

  // Read every page's text first — that's what Claude needs, so the chat is
  // ready even before the pages finish drawing.
  const pages = [];
  const allText = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    pages.push({ page, content });
    allText.push(content.items.map((it) => it.str).join(" "));
  }
  if (state.loadId !== loadId) return; // a newer paper started loading — stop
  state.paperText = allText.join("\n\n");
  els.messages.innerHTML =
    '<div class="welcome">Ready! Ask a question, tap a button above, or ' +
    "highlight text on the PDF.</div>";

  // Now draw the pages.
  els.pdfPages.innerHTML = "";
  for (const { page, content } of pages) {
    if (state.loadId !== loadId) return; // bail if you've switched papers
    await renderPage(page, content);
  }
}

// Draw one page: a sharp canvas image + an invisible text layer for selecting.
async function renderPage(page, content) {
  const dpr = window.devicePixelRatio || 1;

  // Fit the page to the viewer's width, kept within a sensible zoom range.
  const base = page.getViewport({ scale: 1 });
  const targetWidth = Math.max((els.pdfPages.clientWidth || 0) - 8, 320);
  const scale = Math.min(Math.max(targetWidth / base.width, 0.4), 2);
  const viewport = page.getViewport({ scale });

  const pageDiv = document.createElement("div");
  pageDiv.className = "page";
  pageDiv.style.width = `${Math.floor(viewport.width)}px`;
  pageDiv.style.height = `${Math.floor(viewport.height)}px`;
  // PDF.js needs this CSS variable to position the text layer correctly.
  pageDiv.style.setProperty("--scale-factor", scale);

  // The visible image of the page.
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width * dpr);
  canvas.height = Math.floor(viewport.height * dpr);
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;
  pageDiv.appendChild(canvas);

  // The transparent, selectable text on top of the image.
  const textLayer = document.createElement("div");
  textLayer.className = "textLayer";
  pageDiv.appendChild(textLayer);

  els.pdfPages.appendChild(pageDiv);

  // Draw the transparent, selectable text layer first — it's what powers
  // "highlight text to ask about it", and it's quick.
  await pdfjsLib.renderTextLayer({
    textContentSource: content,
    container: textLayer,
    viewport,
  }).promise;

  // Then paint the page image onto the canvas.
  await page.render({
    canvasContext: canvas.getContext("2d"),
    viewport,
    transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null,
  }).promise;
}

// ---------------------------------------------------------------------------
// 3. Capture highlighted text from the PDF
// ---------------------------------------------------------------------------

els.pdfPages.addEventListener("mouseup", () => {
  const picked = window.getSelection().toString().trim();
  if (picked) {
    state.selection = picked;
    els.selectionText.textContent = picked;
    els.selectionChip.classList.remove("hidden");
  } else {
    clearSelection(); // clicking to deselect should drop the chip too
  }
});

function clearSelection() {
  state.selection = "";
  els.selectionChip.classList.add("hidden");
}
document.getElementById("clear-selection").onclick = clearSelection;

// ---------------------------------------------------------------------------
// 4. Chat with Claude
// ---------------------------------------------------------------------------

// Quick-action buttons: each carries its prompt in a data-q attribute.
document.querySelectorAll(".qa[data-q]").forEach((btn) => {
  btn.onclick = () => askClaude(btn.dataset.q);
});

// The "Export notes" button is intentionally unfinished — your exercise!
document.getElementById("export-btn").onclick = () => {
  alert(
    "📝 This button isn't built yet — it's your first vibe-coding exercise!\n\n" +
      "Open VIBE_CODING.md and follow the 'Export notes' walkthrough to build it " +
      "with Claude Code."
  );
};

// Send when the form is submitted (Send button or Enter).
els.form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (state.busy) return;
  const text = els.input.value;
  els.input.value = ""; // only clear the box for questions typed into it
  askClaude(text);
});
els.input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    els.form.requestSubmit();
  }
});

async function askClaude(question) {
  question = question.trim();
  if (!question || state.busy) return;
  if (!state.paperText) {
    addMessage("assistant", "Open a paper first, then I can answer questions about it.");
    return;
  }

  setBusy(true);
  const selection = state.selection; // remember it for this one question

  // Show what the user asked (and note if a selection was attached).
  addMessage("user", question + (selection ? "\n\n↳ (with highlighted text)" : ""));

  // Create an empty assistant bubble and show a thinking indicator.
  const bubble = addMessage("assistant", "");
  bubble.innerHTML = '<span class="thinking">Claude is thinking…</span>';

  // The full user message, matching what the server builds for this turn.
  const expandedUser = selection
    ? `The user highlighted this passage:\n"""\n${selection}\n"""\n\n${question}`
    : question;

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        selection,
        paper_text: state.paperText,
        paper_title: state.paperTitle,
        history: state.history,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      bubble.innerHTML = "";
      bubble.textContent = `⚠️ ${err.detail || "Something went wrong."}`;
      setBusy(false);
      return;
    }

    // Read the streamed answer chunk by chunk and render it as it arrives.
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let answer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      answer += decoder.decode(value, { stream: true });
      bubble.innerHTML = DOMPurify.sanitize(marked.parse(answer));
      els.messages.scrollTop = els.messages.scrollHeight;
    }
    answer += decoder.decode(); // flush any trailing bytes (e.g. µ, ±, em dash)
    bubble.innerHTML = DOMPurify.sanitize(marked.parse(answer));

    // Remember this exchange so follow-up questions have context.
    state.history.push({ role: "user", content: expandedUser });
    state.history.push({ role: "assistant", content: answer });
    clearSelection();
  } catch (e) {
    bubble.innerHTML = "";
    bubble.textContent = `⚠️ Could not reach the server: ${e.message}`;
  } finally {
    setBusy(false);
  }
}

// --- small UI helpers ---

function addMessage(role, text) {
  // The welcome note disappears once a real conversation starts.
  const welcome = els.messages.querySelector(".welcome");
  if (welcome) welcome.remove();

  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.textContent = text;
  els.messages.appendChild(div);
  els.messages.scrollTop = els.messages.scrollHeight;
  return div;
}

function setBusy(busy) {
  state.busy = busy;
  els.sendBtn.disabled = busy;
  els.sendBtn.textContent = busy ? "…" : "Send";
}

// ---------------------------------------------------------------------------
// Start everything.
// ---------------------------------------------------------------------------
loadPaperList();
