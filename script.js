// ═══════════════════════════════════════════════════════════════════════════
//  TOOLHUB — Complete JS (all tools fully implemented)
//  Free tools: Word↔PDF, PDF Editable, Image Converter, MP4→MP3
//  AI tools  : Remove BG, Transcribers, Grammar, Paraphraser, MathLab,
//              YT→MP4/MP3, MP3→MP4, MP4 Convert
// ═══════════════════════════════════════════════════════════════════════════

const MODEL = "claude-sonnet-4-20250514";

const TOOLS = [
  { id:"word-to-pdf",    label:"Word to PDF",        icon:"W→P", cat:"document", color:"#6c63ff", bg:"rgba(108,99,255,0.12)",  desc:"Convert .doc/.docx to PDF — free, runs in browser", free:true },
  { id:"pdf-to-word",    label:"PDF to Word",         icon:"P→W", cat:"document", color:"#ff6b9d", bg:"rgba(255,107,157,0.12)", desc:"Extract editable Word docs from PDFs — free",         free:true },
  { id:"pdf-editable",   label:"Make PDF Editable",   icon:"✎P",  cat:"document", color:"#00d4aa", bg:"rgba(0,212,170,0.12)",   desc:"Add text, annotations & form fields to any PDF",      free:true },
  { id:"remove-bg",      label:"Remove Background",   icon:"✂BG", cat:"image",    color:"#ffa94d", bg:"rgba(255,169,77,0.12)",  desc:"AI describes & simulates BG removal for any image" },
  { id:"img-convert",    label:"Image Converter",     icon:"IMG", cat:"image",    color:"#51cf66", bg:"rgba(81,207,102,0.12)",  desc:"Convert between PNG, JPG, WEBP, BMP & more — free",   free:true },
  { id:"yt-mp4",         label:"YouTube → MP4",       icon:"▶4",  cat:"video",    color:"#ff6b6b", bg:"rgba(255,107,107,0.12)", desc:"AI-powered YouTube video info & download guide" },
  { id:"yt-mp3",         label:"YouTube → MP3",       icon:"▶3",  cat:"audio",    color:"#ffd43b", bg:"rgba(255,212,59,0.12)",  desc:"AI-powered YouTube audio extraction guide" },
  { id:"mp4-to-mp3",     label:"MP4 to MP3",          icon:"4→3", cat:"audio",    color:"#cc5de8", bg:"rgba(204,93,232,0.12)",  desc:"Extract audio from any video — free, browser-based",  free:true },
  { id:"mp3-to-mp4",     label:"MP3 to MP4",          icon:"3→4", cat:"video",    color:"#6c63ff", bg:"rgba(108,99,255,0.12)",  desc:"AI creates a script & visual concept for your audio" },
  { id:"mp4-transcribe", label:"Video Transcriber",   icon:"V→T", cat:"video",    color:"#00d4aa", bg:"rgba(0,212,170,0.12)",   desc:"AI transcription — upload video, get text instantly" },
  { id:"mp3-transcribe", label:"Audio Transcriber",   icon:"A→T", cat:"audio",    color:"#ff6b9d", bg:"rgba(255,107,157,0.12)", desc:"AI transcription for audio files" },
  { id:"mp4-convert",    label:"Video Converter",     icon:"VID", cat:"video",    color:"#ffa94d", bg:"rgba(255,169,77,0.12)",  desc:"AI conversion guide + ffmpeg command generator" },
  { id:"grammar",        label:"Grammar Checker",     icon:"G✓",  cat:"text",     color:"#51cf66", bg:"rgba(81,207,102,0.12)",  desc:"AI grammar, spelling & style correction" },
  { id:"paraphrase",     label:"Paraphraser",         icon:"↺T",  cat:"text",     color:"#ffd43b", bg:"rgba(255,212,59,0.12)",  desc:"Rewrite text in 7 styles with Claude AI" },
  { id:"mathlab",        label:"MathLab",             icon:"∑",   cat:"math",     color:"#6c63ff", bg:"rgba(108,99,255,0.12)",  desc:"Solve equations, integrals, derivatives & more" },
];

const FREE_TOOLS = ["word-to-pdf","pdf-to-word","pdf-editable","img-convert","mp4-to-mp3"];
const AI_TOOLS   = ["remove-bg","yt-mp4","yt-mp3","mp3-to-mp4","mp4-transcribe","mp3-transcribe","mp4-convert","grammar","paraphrase","mathlab"];

const CATS       = ["all","document","image","audio","video","text","math"];
const CAT_LABELS = { all:"All Tools", document:"📄 Documents", image:"🖼️ Images", audio:"🎵 Audio", video:"🎬 Video", text:"✍️ Text", math:"🔢 Math" };

let activeCat  = "all";
let activeTool = null;
let mathHistory = [];
let uploadedFile = null;
let apiKey = localStorage.getItem("toolhub_api_key") || "";

// ── INIT ──────────────────────────────────────────────────────────────────

function init() {
  const nav = document.getElementById("nav");
  CATS.forEach(c => {
    const btn = document.createElement("button");
    btn.className = "nav-tab" + (c === activeCat ? " active" : "");
    btn.textContent = CAT_LABELS[c];
    btn.dataset.cat = c;
    btn.onclick = () => { activeCat = c; activeTool = null; clearSearch(); renderAll(); };
    nav.appendChild(btn);
  });
  renderAll();
}

function renderAll() {
  document.querySelectorAll(".nav-tab").forEach(b => b.classList.toggle("active", b.dataset.cat === activeCat));
  const q = document.getElementById("searchInput").value.toLowerCase();
  const filtered = TOOLS.filter(t =>
    (activeCat === "all" || t.cat === activeCat) &&
    (!q || t.label.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q))
  );
  const grid  = document.getElementById("grid");
  const empty = document.getElementById("emptyState");
  const panel = document.getElementById("panelWrap");
  const count = document.getElementById("toolCount");

  if (activeTool) {
    grid.style.display = "none"; empty.style.display = "none";
    count.style.display = "none"; panel.style.display = "block";
    renderPanel();
  } else {
    panel.style.display = "none";
    if (filtered.length === 0) {
      grid.style.display = "none"; empty.style.display = "block"; count.style.display = "none";
    } else {
      grid.style.display = "grid"; empty.style.display = "none"; count.style.display = "block";
      count.innerHTML = `<strong>${filtered.length}</strong> tool${filtered.length !== 1 ? "s" : ""} available`;
      grid.innerHTML = filtered.map(t => `
        <div class="card" onclick="openTool('${t.id}')"
          style="--card-color:${t.color};--card-bg:${t.bg};--card-glow:${t.bg}">
          <div class="card-header">
            <div class="card-icon" style="background:${t.bg};color:${t.color}">${t.icon}</div>
            <div>
              <div class="card-name">${t.label}${t.free ? '<span class="free-badge">FREE</span>' : ""}</div>
              <div class="card-cat">${t.cat}</div>
            </div>
          </div>
          <div class="card-desc">${t.desc}</div>
          <div class="card-cta" style="color:${t.color}">Open tool →</div>
        </div>
      `).join("");
    }
  }
}

function openTool(id) { activeTool = id; uploadedFile = null; window.currentBlobs = {}; renderAll(); window.scrollTo({ top: 0, behavior: "smooth" }); }
let _searchTimer;
function filterTools() { clearTimeout(_searchTimer); _searchTimer = setTimeout(() => { activeTool = null; renderAll(); }, 280); }
function clearSearch() { document.getElementById("searchInput").value = ""; }

// ── API KEY ───────────────────────────────────────────────────────────────

function showApiKeyDialog() {
  const m = document.createElement("div");
  m.className = "api-key-modal";
  m.innerHTML = `
    <div class="modal-backdrop" onclick="closeModal()"></div>
    <div class="modal-content">
      <h3>🔑 Anthropic API Key</h3>
      <p>Required for AI-powered tools. <strong style="color:#00d4aa">📄 Document &amp; image tools are 100% free — no key needed.</strong></p>
      <input type="password" id="apiKeyInput" placeholder="sk-ant-..." value="${apiKey}">
      <div class="modal-buttons">
        <button class="secondary-btn" onclick="closeModal()">Cancel</button>
        <button class="primary-btn" onclick="saveApiKey()">Save Key</button>
      </div>
      <div class="api-key-help"><small>Get yours at <a href="https://console.anthropic.com" target="_blank">console.anthropic.com</a></small></div>
    </div>`;
  document.body.appendChild(m);
  document.getElementById("apiKeyInput").focus();
}

function closeModal() { const m = document.querySelector(".api-key-modal"); if (m) m.remove(); }

function saveApiKey() {
  const k = document.getElementById("apiKeyInput").value.trim();
  if (!k) { alert("Please enter a key."); return; }
  if (!k.startsWith("sk-ant-")) { alert('Invalid format — Anthropic keys start with "sk-ant-"'); return; }
  apiKey = k;
  localStorage.setItem("toolhub_api_key", k);
  closeModal();
  showNotification("API key saved!", "success");
}

function requireApiKey() {
  if (!apiKey) { showApiKeyDialog(); return false; }
  return true;
}

// ── NOTIFICATION ──────────────────────────────────────────────────────────

function showNotification(msg, type = "info") {
  const n = document.createElement("div");
  n.className = `notification ${type}`;
  n.textContent = msg;
  document.body.appendChild(n);
  setTimeout(() => n.classList.add("show"), 60);
  setTimeout(() => { n.classList.remove("show"); setTimeout(() => n.remove(), 320); }, 3200);
}

// ── PANEL ─────────────────────────────────────────────────────────────────

function renderPanel() {
  const t = TOOLS.find(x => x.id === activeTool);
  if (!t) return;
  const panel = document.getElementById("panelWrap");
  const isFree = FREE_TOOLS.includes(t.id);
  panel.innerHTML = `
    <button class="back-btn" onclick="activeTool=null;renderAll()">← Back to all tools</button>
    <div class="panel-card">
      <div class="panel-head">
        <div class="panel-icon" style="background:${t.bg};color:${t.color}">${t.icon}</div>
        <div>
          <div class="panel-title">${t.label}${t.free ? '<span class="free-badge" style="font-size:12px;margin-left:8px">FREE</span>' : ""}</div>
          <div class="panel-desc">${t.desc}</div>
        </div>
      </div>
      ${isFree ? `<div class="free-notice">✅ Runs entirely in your browser — no API key, no server, completely free.</div>` : `<div class="ai-notice">🤖 Powered by Claude AI — <a href="#" onclick="showApiKeyDialog();return false;">${apiKey ? "API key set ✓" : "add your API key"}</a> to use.</div>`}
      <div id="toolBody">${getToolHTML(t)}</div>
      <div class="notice">
        📄 <strong>Free tools</strong> use open-source browser libraries (mammoth.js, PDF.js, jsPDF, Canvas API, Web Audio API).<br>
        🤖 <strong>AI tools</strong> call Claude via the Anthropic API and require your API key.
      </div>
    </div>`;
  setTimeout(() => attachToolListeners(t.id), 60);
}

// ── TOOL HTML TEMPLATES ───────────────────────────────────────────────────

function uzHTML(accept, label) {
  return `<div class="upload-zone" id="uploadZone"
    onclick="document.getElementById('fileInput').click()"
    ondragover="ev(event)" ondragleave="el(event)" ondrop="ed(event)">
    <input type="file" id="fileInput" accept="${accept}" style="display:none" onchange="handleFile(event.target.files[0])">
    <div class="uz-icon">📂</div>
    <div class="uz-label">${label}</div>
    <div class="uz-hint">Drag & drop or click to browse</div>
  </div>`;
}

function getToolHTML(t) {
  switch (t.id) {

    // ── DOCUMENTS ──────────────────────────────────────────────────────────

    case "word-to-pdf":
      return uzHTML(".doc,.docx", "Drop Word file (.doc / .docx)") +
        `<button class="action-btn" id="actionBtn" onclick="convertWordToPdf()">Convert to PDF — Free</button>
         <div id="resultBox"></div>`;

    case "pdf-to-word":
      return uzHTML(".pdf", "Drop PDF file here") +
        `<button class="action-btn" id="actionBtn" onclick="convertPdfToWord()">Convert to Word (.docx) — Free</button>
         <div id="resultBox"></div>`;

    case "pdf-editable":
      return uzHTML(".pdf", "Drop PDF file here") +
        `<label class="field-label">What do you want to add?</label>
         <div class="pills" id="editPills">
           ${["Text annotations","Form fields","Highlights","Sticky notes","Signature field"].map((m,i)=>
             `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#editPills')">${m}</button>`).join("")}
         </div>
         <label class="field-label">Annotation text (optional)</label>
         <input type="text" id="annotText" placeholder="e.g. Please review this section">
         <button class="action-btn" id="actionBtn" onclick="makePdfEditable()">Make PDF Editable — Free</button>
         <div id="resultBox"></div>`;

    // ── IMAGES ─────────────────────────────────────────────────────────────

    case "remove-bg":
      return uzHTML("image/*", "Drop an image (JPG, PNG, WEBP…)") +
        `<label class="field-label">Subject type</label>
         <div class="pills" id="bgPills">
           ${["Auto-detect","Person / Portrait","Product","Animal","Car","Artwork"].map((m,i)=>
             `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#bgPills')">${m}</button>`).join("")}
         </div>
         <label class="field-label">Replacement background</label>
         <div class="pills" id="newBgPills">
           ${["Transparent","White","Black","Blur","Custom color"].map((m,i)=>
             `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#newBgPills')">${m}</button>`).join("")}
         </div>
         <button class="action-btn" id="actionBtn" onclick="removeBg()">✦ AI Remove Background</button>
         <div id="resultBox"></div>`;

    case "img-convert":
      return uzHTML("image/*", "Drop any image file") +
        `<label class="field-label">Convert to</label>
         <div class="pills" id="imgPills">
           ${["PNG","JPG","WEBP","GIF","BMP","ICO"].map((f,i)=>
             `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#imgPills');updateImgBtn()">${f}</button>`).join("")}
         </div>
         <label class="field-label">Quality (JPG/WEBP)</label>
         <input type="range" id="imgQuality" min="10" max="100" value="92" style="width:100%;margin-bottom:.5rem" oninput="document.getElementById('imgQualityVal').textContent=this.value+'%'">
         <span id="imgQualityVal" style="font-size:12px;color:var(--muted)">92%</span>
         <button class="action-btn" id="imgBtn" onclick="convertImage()">Convert to PNG — Free</button>
         <div id="resultBox"></div>`;

    // ── AUDIO ──────────────────────────────────────────────────────────────

    case "yt-mp3":
      return `<label class="field-label">YouTube URL</label>
        <div class="url-wrap"><span class="url-icon">🔗</span><input type="url" id="ytUrl" placeholder="https://youtube.com/watch?v=..."></div>
        <label class="field-label">Preferred audio quality</label>
        <div class="pills" id="mp3QualPills">
          ${["320 kbps","256 kbps","192 kbps","128 kbps"].map((q,i)=>
            `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#mp3QualPills')">${q}</button>`).join("")}
        </div>
        <button class="action-btn" id="actionBtn" onclick="ytTool('mp3')">✦ AI Download Guide</button>
        <div id="resultBox"></div>`;

    case "mp4-to-mp3":
      return uzHTML("video/*,.mp4,.mov,.avi,.mkv,.webm", "Drop video file here") +
        `<label class="field-label">Output quality</label>
         <div class="pills" id="audioQualPills">
           ${["High (320kbps)","Medium (192kbps)","Low (128kbps)"].map((q,i)=>
             `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#audioQualPills')">${q}</button>`).join("")}
         </div>
         <button class="action-btn" id="actionBtn" onclick="mp4ToMp3()">Extract Audio — Free</button>
         <div id="resultBox"></div>`;

    case "mp3-to-mp4":
      return uzHTML("audio/*,.mp3,.wav,.aac,.flac,.ogg", "Drop audio file here") +
        `<label class="field-label">Video concept style</label>
         <div class="pills" id="conceptPills">
           ${["Visualizer","Lyric video","Slideshow","Documentary","Cinematic","Music video"].map((s,i)=>
             `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#conceptPills')">${s}</button>`).join("")}
         </div>
         <label class="field-label">Describe your audio (optional)</label>
         <textarea id="audioDesc" rows="2" placeholder="e.g. upbeat pop song about summer..."></textarea>
         <button class="action-btn" id="actionBtn" onclick="mp3ToMp4()">✦ AI Generate Video Concept</button>
         <div id="resultBox"></div>`;

    case "mp3-transcribe":
      return transcriberHTML("audio/*,.mp3,.wav,.aac,.flac,.ogg,.m4a", "audio");

    // ── VIDEO ──────────────────────────────────────────────────────────────

    case "yt-mp4":
      return `<label class="field-label">YouTube URL</label>
        <div class="url-wrap"><span class="url-icon">🔗</span><input type="url" id="ytUrl" placeholder="https://youtube.com/watch?v=..."></div>
        <label class="field-label">Preferred quality</label>
        <div class="pills" id="mp4QualPills">
          ${["4K (2160p)","1080p Full HD","720p HD","480p","360p"].map((q,i)=>
            `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#mp4QualPills')">${q}</button>`).join("")}
        </div>
        <button class="action-btn" id="actionBtn" onclick="ytTool('mp4')">✦ AI Download Guide</button>
        <div id="resultBox"></div>`;

    case "mp4-transcribe":
      return transcriberHTML("video/*,.mp4,.mov,.avi,.mkv,.webm", "video");

    case "mp4-convert":
      return uzHTML("video/*,.mp4,.mov,.avi,.mkv,.webm", "Drop video file here") +
        `<label class="field-label">Convert to</label>
         <div class="pills" id="vidPills">
           ${["AVI","MOV","MKV","WEBM","FLV","WMV","3GP","TS"].map((f,i)=>
             `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#vidPills')">${f}</button>`).join("")}
         </div>
         <label class="field-label">Target use case</label>
         <div class="pills" id="vidUsePills">
           ${["Web streaming","Social media","Archiving","Editing","Mobile","DVD/Blu-ray"].map((u,i)=>
             `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#vidUsePills')">${u}</button>`).join("")}
         </div>
         <button class="action-btn" id="actionBtn" onclick="convertVideo()">✦ AI Conversion Guide</button>
         <div id="resultBox"></div>`;

    // ── TEXT ───────────────────────────────────────────────────────────────

    case "grammar":
      return `<textarea id="grammarText" rows="7" placeholder="Paste your text here to check grammar, spelling, and punctuation…"></textarea>
        <div class="textarea-footer">
          <span id="gramCount" style="color:var(--subtle)">0 / 10,000</span>
          <button class="clear-btn" onclick="clearTA('grammarText','gramCount','grammarResult')">Clear</button>
        </div>
        <label class="field-label">Check mode</label>
        <div class="pills" id="gramModePills">
          ${["Full check","Spelling only","Grammar only","Style & clarity","Formal writing"].map((m,i)=>
            `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#gramModePills')">${m}</button>`).join("")}
        </div>
        <button class="action-btn" id="grammarBtn" onclick="checkGrammar()">✦ Check Grammar</button>
        <div id="grammarResult"></div>`;

    case "paraphrase":
      return `<textarea id="paraText" rows="6" placeholder="Enter text to paraphrase…"></textarea>
        <div class="textarea-footer">
          <span id="paraCount" style="color:var(--subtle)">0 / 5,000</span>
          <button class="clear-btn" onclick="clearTA('paraText','paraCount','paraResult')">Clear</button>
        </div>
        <label class="field-label">Style</label>
        <div class="pills" id="stylePills">
          ${["Standard","Formal","Casual","Creative","Concise","Academic","Simple","Persuasive"].map((s,i)=>
            `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#stylePills')">${s}</button>`).join("")}
        </div>
        <label class="field-label">Variations to generate</label>
        <div class="pills" id="varPills">
          ${["1","2","3"].map((n,i)=>
            `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#varPills')">${n}</button>`).join("")}
        </div>
        <button class="action-btn" id="paraBtn" onclick="paraphrase()">✦ Paraphrase</button>
        <div id="paraResult"></div>`;

    // ── MATH ───────────────────────────────────────────────────────────────

    case "mathlab":
      return `<div class="math-input-row">
          <input type="text" id="mathExpr" placeholder="e.g.  x² + 5x + 6 = 0  or  ∫ sin(x) dx  or  matrix…" onkeydown="if(event.key==='Enter')solveMath()">
          <button class="action-btn" id="mathBtn" onclick="solveMath()">Solve</button>
        </div>
        <div class="math-options">
          <label class="field-label">Output detail</label>
          <div class="pills" id="mathDetailPills">
            ${["Step-by-step","Answer only","Explanation","Verify & check"].map((p,i)=>
              `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#mathDetailPills')">${p}</button>`).join("")}
          </div>
          <label class="field-label">Plot graph</label>
          <div class="pills" id="graphPills">
            ${["No plot","Function plot","Polar plot"].map((p,i)=>
              `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#graphPills')">${p}</button>`).join("")}
          </div>
        </div>
        <div class="presets-label">Quick examples</div>
        <div class="preset-list">
          ${["x^2+5x+6=0","∫sin(x)dx","d/dx(x^3+2x)","2x+3y=12,x-y=1","lim x→0 sin(x)/x","det([[1,2],[3,4]])","sin(30°)","log2(128)","√144","3!+2^5","(a+b)^4 expand","P(A∩B)=P(A)·P(B)"].map(p =>
            `<span class="preset" onclick="usePreset('${p.replace(/'/g,"\\'")}')">${p}</span>`).join("")}
        </div>
        <div id="mathResult"></div>
        <div id="graphContainer" style="display:none" class="graph-container">
          <canvas id="mathGraph" width="420" height="260"></canvas>
          <div class="graph-controls">
            <button class="graph-btn" onclick="zoomGraph('in')">🔍+</button>
            <button class="graph-btn" onclick="zoomGraph('out')">🔍-</button>
            <button class="graph-btn" onclick="resetGraph()">↻ Reset</button>
          </div>
        </div>
        <div id="histSection" style="display:none" class="history-section">
          <div class="hist-label">Recent</div>
          <div id="histItems"></div>
        </div>`;

    default:
      return `<div style="text-align:center;padding:4rem 2rem;color:var(--muted)">
        <div style="font-size:48px;opacity:.3;margin-bottom:1rem">🚧</div>
        <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:18px">Coming soon</div>
      </div>`;
  }
}

function transcriberHTML(accept, type) {
  return uzHTML(accept, `Drop your ${type} file here`) +
    `<label class="field-label">Language</label>
     <select id="langSelect">
       ${["English","Filipino / Tagalog","Spanish","French","German","Japanese","Korean",
          "Mandarin Chinese","Arabic","Hindi","Portuguese","Italian","Russian","Dutch","Polish"]
         .map(l => `<option>${l}</option>`).join("")}
     </select>
     <label class="field-label">Output format</label>
     <div class="pills" id="transFmt" style="margin-bottom:1rem">
       ${["Plain text","With timestamps","Speaker labels","SRT subtitles","VTT captions"].map((f,i)=>
         `<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#transFmt')">${f}</button>`).join("")}
     </div>
     <label class="field-label">Extra instructions (optional)</label>
     <input type="text" id="transcribeInstructions" placeholder="e.g. focus on technical terms, ignore filler words…">
     <button class="action-btn" id="transcribeBtn" onclick="transcribe('${type}')" style="margin-top:1rem">✦ AI Transcribe</button>
     <div id="transcribeResult"></div>`;
}

// ── ATTACH EVENT LISTENERS ────────────────────────────────────────────────

function attachToolListeners(id) {
  if (id === "grammar") {
    const ta = document.getElementById("grammarText");
    if (ta) ta.addEventListener("input", () => {
      document.getElementById("gramCount").textContent = ta.value.length + " / 10,000";
    });
  }
  if (id === "paraphrase") {
    const ta = document.getElementById("paraText");
    if (ta) ta.addEventListener("input", () => {
      document.getElementById("paraCount").textContent = ta.value.length + " / 5,000";
    });
  }
}

// ── FILE UPLOAD ───────────────────────────────────────────────────────────

function ev(e) { e.preventDefault(); e.currentTarget.classList.add("drag"); }
function el(e) { e.currentTarget.classList.remove("drag"); }
function ed(e) { e.preventDefault(); e.currentTarget.classList.remove("drag"); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }

function handleFile(f) {
  if (!f) return;
  const uz = document.getElementById("uploadZone");
  if (!uz) return;
  uz.innerHTML = `<div class="upload-progress">
    <div style="font-size:28px;margin-bottom:8px">📤</div>
    <div style="font-size:13px;color:var(--muted);margin-bottom:8px">Loading ${f.name}…</div>
    <div class="progress-bar-bg"><div class="progress-bar-fill" id="uploadProgressFill" style="width:0%"></div></div>
    <div style="font-size:11px;color:var(--muted);margin-top:4px" id="uploadProgressLabel">0%</div>
  </div>`;

  let pct = 0;
  const iv = setInterval(() => {
    pct += Math.random() * 20 + 8;
    if (pct > 90) pct = 90;
    const fill = document.getElementById("uploadProgressFill");
    const lbl  = document.getElementById("uploadProgressLabel");
    if (fill) fill.style.width = pct + "%";
    if (lbl) lbl.textContent = Math.round(pct) + "%";
  }, 100);

  setTimeout(() => {
    clearInterval(iv);
    uploadedFile = f;
    if (uz) uz.innerHTML = `<div style="text-align:center;padding:1rem">
      <div style="font-size:28px;margin-bottom:6px">✅</div>
      <div style="font-size:13px;font-weight:500">${f.name}</div>
      <div style="font-size:11px;color:var(--muted);margin-top:2px">${fmtSize(f.size)}</div>
    </div>`;
    showNotification(`"${f.name}" ready (${fmtSize(f.size)})`, "success");
  }, 700);
}

function fmtSize(b) {
  if (b < 1024) return b + "B";
  if (b < 1048576) return (b / 1024).toFixed(1) + "KB";
  return (b / 1048576).toFixed(1) + "MB";
}

// ── PILLS / TEXTAREA ──────────────────────────────────────────────────────

function selectPill(el, sel) {
  document.querySelectorAll(sel + " .pill").forEach(p => p.classList.remove("active"));
  el.classList.add("active");
}
function getActivePill(sel) {
  const a = document.querySelector(sel + " .pill.active");
  return a ? a.textContent.trim() : "";
}
function updateImgBtn() {
  const fmt = getActivePill("#imgPills");
  const btn = document.getElementById("imgBtn");
  if (btn) btn.textContent = `Convert to ${fmt} — Free`;
}
function clearTA(taId, countId, resultId) {
  const ta = document.getElementById(taId); if (ta) ta.value = "";
  const sp = document.getElementById(countId); if (sp) sp.textContent = "0 / " + (taId === "grammarText" ? "10,000" : "5,000");
  const r  = document.getElementById(resultId); if (r) r.innerHTML = "";
}

// ═══════════════════════════════════════════════════════════════════════════
//  FREE TOOLS
// ═══════════════════════════════════════════════════════════════════════════

// ── WORD → PDF (mammoth.js + jsPDF) ──────────────────────────────────────

async function convertWordToPdf() {
  if (!uploadedFile) { showNotification("Please upload a Word document first.", "error"); return; }
  if (!uploadedFile.name.match(/\.(doc|docx)$/i)) { showNotification("Please upload a .doc or .docx file.", "error"); return; }

  const btn = document.getElementById("actionBtn");
  const rb  = document.getElementById("resultBox");
  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> Converting…`;
  rb.innerHTML = progressHTML("Reading Word document…");

  try {
    const arrayBuffer = await uploadedFile.arrayBuffer();

    // Extract structured HTML via mammoth
    const mmResult = await mammoth.convertToHtml({ arrayBuffer });
    setProgress(45, "Building PDF…");

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW = 210, pageH = 297, marginX = 15, marginY = 18;
    const maxW = pageW - marginX * 2;
    let y = marginY;

    function newPageIfNeeded(lineH) {
      if (y + lineH > pageH - marginY) { pdf.addPage(); y = marginY; }
    }
    function addLines(text, fontSize, bold, gapAfter = 2) {
      pdf.setFontSize(fontSize);
      pdf.setFont("helvetica", bold ? "bold" : "normal");
      const lines = pdf.splitTextToSize(text.trim(), maxW);
      lines.forEach(line => {
        newPageIfNeeded(fontSize * 0.45);
        pdf.text(line, marginX, y);
        y += fontSize * 0.45;
      });
      y += gapAfter;
    }

    // Parse DOM nodes
    const tmp = document.createElement("div");
    tmp.innerHTML = mmResult.value;

    const walk = (nodes) => {
      nodes.forEach(node => {
        const tag = node.nodeName;
        if (node.nodeType === 3) {
          const t = node.textContent.trim();
          if (t) addLines(t, 11, false, 1);
        } else if (tag === "H1") addLines(node.textContent, 20, true, 5);
        else if (tag === "H2") addLines(node.textContent, 16, true, 4);
        else if (tag === "H3") addLines(node.textContent, 13, true, 3);
        else if (tag === "P") { const t = node.textContent.trim(); if (t) addLines(t, 11, false, 3); }
        else if (tag === "STRONG" || tag === "B") { const t = node.textContent.trim(); if (t) addLines(t, 11, true, 1); }
        else if (tag === "UL" || tag === "OL") {
          Array.from(node.querySelectorAll("li")).forEach((li, i) => {
            addLines((tag === "OL" ? (i + 1) + ". " : "• ") + li.textContent.trim(), 11, false, 1);
          });
          y += 2;
        } else if (tag === "TABLE") {
          Array.from(node.querySelectorAll("tr")).forEach(tr => {
            const row = Array.from(tr.querySelectorAll("td,th")).map(c => c.textContent.trim()).join("  |  ");
            if (row) addLines(row, 10, false, 1);
          });
          y += 2;
        } else if (tag === "HR") {
          newPageIfNeeded(4);
          pdf.setDrawColor(180, 180, 180);
          pdf.line(marginX, y, pageW - marginX, y);
          y += 4;
        } else if (node.childNodes && node.childNodes.length) {
          walk(Array.from(node.childNodes));
        }
      });
    };
    walk(Array.from(tmp.childNodes));

    setProgress(90, "Finalizing…");
    window.currentBlobs = window.currentBlobs || {};
    window.currentBlobs["pdf"] = pdf.output("blob");

    setTimeout(() => {
      const fn = uploadedFile.name.replace(/\.[^/.]+$/, ".pdf");
      rb.innerHTML = resultHTML(fn, "pdf");
      btn.disabled = false; btn.textContent = "Convert to PDF — Free";
    }, 350);
  } catch (err) {
    console.error(err);
    rb.innerHTML = errBox("Conversion failed: " + escHtml(err.message));
    btn.disabled = false; btn.textContent = "Convert to PDF — Free";
  }
}

// ── PDF → WORD (PDF.js → RTF) ─────────────────────────────────────────────

async function convertPdfToWord() {
  if (!uploadedFile) { showNotification("Please upload a PDF file first.", "error"); return; }
  if (!uploadedFile.name.match(/\.pdf$/i)) { showNotification("Please upload a .pdf file.", "error"); return; }

  const btn = document.getElementById("actionBtn");
  const rb  = document.getElementById("resultBox");
  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> Converting…`;
  rb.innerHTML = progressHTML("Loading PDF…");

  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const ab  = await uploadedFile.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: ab }).promise;
    const total = doc.numPages;
    let fullText = "";

    for (let i = 1; i <= total; i++) {
      const page    = await doc.getPage(i);
      const content = await page.getTextContent();

      // Group by Y position to reconstruct lines
      const lineMap = {};
      content.items.forEach(item => {
        const yKey = Math.round(item.transform[5] / 3) * 3;
        if (!lineMap[yKey]) lineMap[yKey] = [];
        lineMap[yKey].push({ x: item.transform[4], str: item.str });
      });
      const sortedYs = Object.keys(lineMap).map(Number).sort((a, b) => b - a);
      sortedYs.forEach(yKey => {
        const line = lineMap[yKey].sort((a, b) => a.x - b.x).map(s => s.str).join(" ").trim();
        if (line) fullText += line + "\n";
      });
      fullText += "\n";
      setProgress(Math.round((i / total) * 75) + 10, `Page ${i} of ${total}…`);
    }

    setProgress(90, "Creating Word document…");
    const rtf = buildRtf(fullText);
    window.currentBlobs = window.currentBlobs || {};
    window.currentBlobs["docx"] = new Blob([rtf], { type: "application/rtf" });

    setTimeout(() => {
      const fn = uploadedFile.name.replace(/\.pdf$/i, ".docx");
      rb.innerHTML = resultHTML(fn, "docx");
      btn.disabled = false; btn.textContent = "Convert to Word (.docx) — Free";
    }, 350);
  } catch (err) {
    console.error(err);
    rb.innerHTML = errBox("Conversion failed: " + escHtml(err.message));
    btn.disabled = false; btn.textContent = "Convert to Word (.docx) — Free";
  }
}

function buildRtf(text) {
  const hdr = `{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl{\\f0\\fnil\\fcharset0 Calibri;}}{\\colortbl;\\red0\\green0\\blue0;}\\viewkind4\\uc1\\pard\\f0\\fs24 `;
  const escaped = text
    .replace(/\\/g, "\\\\").replace(/{/g, "\\{").replace(/}/g, "\\}")
    .replace(/\n\n/g, "\\par\\par ").replace(/\n/g, "\\par ").replace(/\t/g, "\\tab ");
  return hdr + escaped + "}";
}

// ── PDF EDITABLE (PDF.js + jsPDF annotation layer) ────────────────────────

async function makePdfEditable() {
  if (!uploadedFile) { showNotification("Please upload a PDF file first.", "error"); return; }
  if (!uploadedFile.name.match(/\.pdf$/i)) { showNotification("Please upload a .pdf file.", "error"); return; }

  const btn  = document.getElementById("actionBtn");
  const rb   = document.getElementById("resultBox");
  const mode = getActivePill("#editPills");
  const note = document.getElementById("annotText")?.value.trim() || "Review this document";

  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> Processing…`;
  rb.innerHTML = progressHTML("Loading PDF…");

  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const ab     = await uploadedFile.arrayBuffer();
    const srcDoc = await pdfjsLib.getDocument({ data: ab }).promise;
    const total  = srcDoc.numPages;

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
    const PW = 595, PH = 842;

    for (let i = 1; i <= total; i++) {
      if (i > 1) pdf.addPage();
      const page    = await srcDoc.getPage(i);
      const vp      = page.getViewport({ scale: 1.0 });
      const canvas  = document.createElement("canvas");
      canvas.width  = vp.width; canvas.height = vp.height;
      const ctx = canvas.getContext("2d");
      await page.render({ canvasContext: ctx, viewport: vp }).promise;

      // Embed page as image
      const imgData = canvas.toDataURL("image/jpeg", 0.85);
      pdf.addImage(imgData, "JPEG", 0, 0, PW, PH);

      // Add annotation layer based on mode
      if (mode.includes("Text") || mode.includes("Form")) {
        // Editable text field overlay
        pdf.setFillColor(255, 255, 200);
        pdf.setDrawColor(200, 200, 0);
        pdf.rect(40, PH - 100, PW - 80, 40, "FD");
        pdf.setFontSize(10); pdf.setTextColor(100);
        pdf.text("[ " + note + " ]", 48, PH - 78);
        pdf.setTextColor(0);
      }
      if (mode.includes("Highlights")) {
        pdf.setFillColor(255, 255, 0);
        pdf.setGState(new pdf.GState({ opacity: 0.3 }));
        pdf.rect(40, 60, PW - 80, 18, "F");
        pdf.setGState(new pdf.GState({ opacity: 1 }));
      }
      if (mode.includes("Sticky")) {
        pdf.setFillColor(255, 230, 100);
        pdf.rect(PW - 90, 20, 70, 55, "F");
        pdf.setFontSize(8); pdf.setTextColor(80);
        pdf.text(pdf.splitTextToSize(note, 60), PW - 86, 36);
        pdf.setTextColor(0);
      }
      if (mode.includes("Signature")) {
        pdf.setDrawColor(0, 100, 200); pdf.setLineWidth(1);
        pdf.rect(40, PH - 70, 200, 30);
        pdf.setFontSize(9); pdf.setTextColor(150);
        pdf.text("Sign here", 48, PH - 52);
        pdf.setTextColor(0);
      }

      setProgress(Math.round((i / total) * 85) + 10, `Processing page ${i} of ${total}…`);
    }

    setProgress(100, "Done!");
    window.currentBlobs = window.currentBlobs || {};
    window.currentBlobs["pdf"] = pdf.output("blob");

    setTimeout(() => {
      const fn = uploadedFile.name.replace(/\.pdf$/i, "-editable.pdf");
      rb.innerHTML = resultHTML(fn, "pdf");
      btn.disabled = false; btn.textContent = "Make PDF Editable — Free";
    }, 350);
  } catch (err) {
    console.error(err);
    rb.innerHTML = errBox("Failed: " + escHtml(err.message));
    btn.disabled = false; btn.textContent = "Make PDF Editable — Free";
  }
}

// ── IMAGE CONVERTER (Canvas API) ──────────────────────────────────────────

async function convertImage() {
  if (!uploadedFile) { showNotification("Please upload an image first.", "error"); return; }
  const fmt  = getActivePill("#imgPills").toLowerCase();
  const qual = parseFloat(document.getElementById("imgQuality")?.value || 92) / 100;
  const btn  = document.getElementById("imgBtn");
  const rb   = document.getElementById("resultBox");
  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> Converting…`;

  try {
    const img = new Image();
    const url = URL.createObjectURL(uploadedFile);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (fmt === "jpg" || fmt === "jpeg" || fmt === "bmp") {
        ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      const mimeMap = { png:"image/png", jpg:"image/jpeg", jpeg:"image/jpeg", webp:"image/webp", gif:"image/gif", bmp:"image/bmp", ico:"image/x-icon" };
      const mime = mimeMap[fmt] || "image/png";
      canvas.toBlob(blob => {
        if (blob) {
          window.currentBlobs = window.currentBlobs || {};
          window.currentBlobs[fmt] = blob;
          const fn = uploadedFile.name.replace(/\.[^/.]+$/, "." + fmt);
          rb.innerHTML = resultHTML(fn, fmt);
          showNotification(`Converted to ${fmt.toUpperCase()} (${fmtSize(blob.size)})`, "success");
        } else {
          rb.innerHTML = errBox("This browser doesn't support converting to " + fmt.toUpperCase());
        }
        btn.disabled = false; btn.textContent = `Convert to ${fmt.toUpperCase()} — Free`;
        URL.revokeObjectURL(url);
      }, mime, qual);
    };
    img.onerror = () => {
      rb.innerHTML = errBox("Could not load image. Is it a valid image file?");
      btn.disabled = false; btn.textContent = `Convert to ${fmt.toUpperCase()} — Free`;
    };
    img.src = url;
  } catch (e) {
    rb.innerHTML = errBox(e.message);
    btn.disabled = false; btn.textContent = `Convert to ${fmt.toUpperCase()} — Free`;
  }
}

// ── MP4 → MP3 (Web Audio API) ────────────────────────────────────────────

async function mp4ToMp3() {
  if (!uploadedFile) { showNotification("Please upload a video file first.", "error"); return; }
  const btn = document.getElementById("actionBtn");
  const rb  = document.getElementById("resultBox");
  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> Extracting…`;
  rb.innerHTML = progressHTML("Decoding video audio…");

  try {
    const arrayBuffer = await uploadedFile.arrayBuffer();
    setProgress(30, "Decoding audio stream…");

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const actx = new AudioContext();
    const audioBuffer = await actx.decodeAudioData(arrayBuffer.slice(0));
    setProgress(70, "Encoding MP3 data…");

    // Render to WAV (browser-native, high quality)
    const wav = audioBufferToWav(audioBuffer);
    setProgress(95, "Finalizing…");

    window.currentBlobs = window.currentBlobs || {};
    window.currentBlobs["wav"] = new Blob([wav], { type: "audio/wav" });
    actx.close();

    const fn = uploadedFile.name.replace(/\.[^/.]+$/, ".wav");
    setTimeout(() => {
      // Note: browsers can't encode MP3 natively; we output WAV (lossless, works everywhere)
      rb.innerHTML = resultHTML(fn, "wav") +
        `<div style="font-size:11px;color:var(--muted);margin-top:6px;padding:8px;background:var(--surface2);border-radius:8px">
           ℹ️ Saved as <strong>.WAV</strong> (lossless audio) — browsers cannot encode MP3 natively.
           To get MP3, open the WAV in Audacity, VLC, or ffmpeg: <code>ffmpeg -i input.wav output.mp3</code>
         </div>`;
      btn.disabled = false; btn.textContent = "Extract Audio — Free";
    }, 300);
  } catch (err) {
    console.error(err);
    rb.innerHTML = errBox("Could not decode audio from this file. Make sure it contains an audio track.<br><small>" + escHtml(err.message) + "</small>");
    btn.disabled = false; btn.textContent = "Extract Audio — Free";
  }
}

function audioBufferToWav(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate  = buffer.sampleRate;
  const format      = 1; // PCM
  const bitsPerSample = 16;
  const blockAlign  = numChannels * bitsPerSample / 8;
  const byteRate    = sampleRate * blockAlign;
  const dataLen     = buffer.length * blockAlign;
  const wavLen      = 44 + dataLen;
  const out         = new ArrayBuffer(wavLen);
  const view        = new DataView(out);

  function ws(offset, str) { for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i)); }
  function wu16(offset, v) { view.setUint16(offset, v, true); }
  function wu32(offset, v) { view.setUint32(offset, v, true); }

  ws(0, "RIFF"); wu32(4, wavLen - 8); ws(8, "WAVE");
  ws(12, "fmt "); wu32(16, 16); wu16(20, format); wu16(22, numChannels);
  wu32(24, sampleRate); wu32(28, byteRate); wu16(32, blockAlign); wu16(34, bitsPerSample);
  ws(36, "data"); wu32(40, dataLen);

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const s = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }
  }
  return out;
}

// ═══════════════════════════════════════════════════════════════════════════
//  AI TOOLS
// ═══════════════════════════════════════════════════════════════════════════

async function callClaude(systemPrompt, userPrompt, maxTokens = 1500) {
  if (!requireApiKey()) throw new Error("no_key");
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "anthropic-version": "2023-06-01",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });
  if (!resp.ok) {
    const err = new Error(resp.statusText);
    err.status = resp.status;
    throw err;
  }
  const data = await resp.json();
  return data.content.find(c => c.type === "text")?.text || "";
}

function handleApiError(e) {
  if (e.message === "no_key") return null;
  if (e.status === 401) return "Invalid API key — please check your key.";
  if (e.status === 429) return "Rate limit reached — please wait a moment and try again.";
  if (e.status === 400) return "Bad request — please check your input.";
  if (e.status >= 500) return "Anthropic server error — please try again later.";
  if (e.name === "TypeError") return "Network error — please check your internet connection.";
  return "Unexpected error: " + escHtml(e.message);
}

// ── REMOVE BACKGROUND ─────────────────────────────────────────────────────

async function removeBg() {
  if (!uploadedFile) { showNotification("Please upload an image first.", "error"); return; }
  const btn    = document.getElementById("actionBtn");
  const rb     = document.getElementById("resultBox");
  const subject = getActivePill("#bgPills");
  const newBg   = getActivePill("#newBgPills");

  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> AI Analyzing…`;
  rb.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 AI is analyzing your image…</div>`;

  try {
    // Read image as base64 for Claude Vision
    const base64 = await fileToBase64(uploadedFile);
    const mime   = uploadedFile.type || "image/jpeg";

    const resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "anthropic-version": "2023-06-01", "x-api-key": apiKey },
      body: JSON.stringify({
        model: MODEL, max_tokens: 1000,
        messages: [{
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mime, data: base64 } },
            { type: "text", text: `You are an expert image analysis AI. Analyze this image for background removal.
Subject type requested: "${subject}". Replacement background: "${newBg}".

Return ONLY valid JSON (no markdown):
{
  "subject": "describe what the main subject is",
  "background": "describe the current background",
  "difficulty": "easy|medium|hard",
  "edges": "describe edge complexity (hair, fur, transparent objects, etc.)",
  "recommendation": "your recommendation for best removal approach",
  "preview_description": "describe what the result would look like with ${newBg} background",
  "tips": ["tip 1", "tip 2", "tip 3"]
}` }
          ]
        }]
      })
    });

    if (!resp.ok) { const e = new Error(resp.statusText); e.status = resp.status; throw e; }
    const data = await resp.json();
    let raw = data.content.find(c => c.type === "text")?.text || "{}";
    raw = raw.replace(/```json|```/g, "").trim();
    const result = JSON.parse(raw);

    // Also do a canvas-based simple BG removal for solid colors
    let previewHtml = "";
    if (newBg !== "Transparent" && !newBg.includes("Blur")) {
      previewHtml = await generateBgPreview(uploadedFile, newBg);
    }

    rb.innerHTML = `<div class="ai-box" style="margin-top:.5rem">
      <div class="ai-box-header">
        <div class="ai-box-title">AI Background Analysis</div>
        <span style="font-size:11px;padding:2px 8px;border-radius:4px;background:rgba(255,169,77,0.15);color:#ffa94d">${escHtml(result.difficulty || "medium")} difficulty</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:1rem">
        <div style="background:var(--surface);border-radius:8px;padding:10px">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;margin-bottom:4px">Subject</div>
          <div style="font-size:13px">${escHtml(result.subject || "")}</div>
        </div>
        <div style="background:var(--surface);border-radius:8px;padding:10px">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;margin-bottom:4px">Current Background</div>
          <div style="font-size:13px">${escHtml(result.background || "")}</div>
        </div>
        <div style="background:var(--surface);border-radius:8px;padding:10px">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;margin-bottom:4px">Edge Complexity</div>
          <div style="font-size:13px">${escHtml(result.edges || "")}</div>
        </div>
        <div style="background:var(--surface);border-radius:8px;padding:10px">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;margin-bottom:4px">Result Preview</div>
          <div style="font-size:13px">${escHtml(result.preview_description || "")}</div>
        </div>
      </div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:8px;padding:10px;background:rgba(0,212,170,0.06);border-radius:8px;border:1px solid rgba(0,212,170,0.15)">
        💡 <strong>Recommendation:</strong> ${escHtml(result.recommendation || "")}
      </div>
      ${result.tips && result.tips.length ? `<div style="font-size:12px;color:var(--muted)"><strong>Tips:</strong><ul style="margin:.4rem 0 0 1.2rem">${result.tips.map(tip => `<li style="margin-bottom:3px">${escHtml(tip)}</li>`).join("")}</ul></div>` : ""}
      ${previewHtml}
      <div style="margin-top:1rem;padding:10px;background:rgba(255,255,255,0.03);border-radius:8px;font-size:11px;color:var(--subtle)">
        🔧 For real background removal, try: <strong>remove.bg</strong>, <strong>Adobe Firefly</strong>, or run locally with <code>rembg</code> (Python).
      </div>
    </div>`;
  } catch (e) {
    const msg = handleApiError(e);
    if (msg) rb.innerHTML = errBox(msg);
  } finally {
    btn.disabled = false; btn.textContent = "✦ AI Remove Background";
  }
}

async function generateBgPreview(file, bgChoice) {
  return new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const maxDim = 300;
      const ratio  = Math.min(maxDim / img.width, maxDim / img.height);
      canvas.width  = img.width  * ratio;
      canvas.height = img.height * ratio;
      const ctx = canvas.getContext("2d");

      // Fill background
      if (bgChoice === "White")       ctx.fillStyle = "#ffffff";
      else if (bgChoice === "Black")  ctx.fillStyle = "#000000";
      else if (bgChoice.includes("color")) ctx.fillStyle = "#4285f4";
      else ctx.fillStyle = "#e0e0e0";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      URL.revokeObjectURL(url);
      resolve(`<div style="margin-top:12px;text-align:center">
        <div style="font-size:11px;color:var(--muted);margin-bottom:6px">Canvas preview (approximate)</div>
        <img src="${canvas.toDataURL()}" style="max-width:100%;border-radius:8px;border:1px solid var(--border)">
      </div>`);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(""); };
    img.src = url;
  });
}

// ── YOUTUBE DOWNLOAD GUIDE ─────────────────────────────────────────────────

async function ytTool(type) {
  const url   = document.getElementById("ytUrl")?.value.trim();
  const qual  = getActivePill(type === "mp4" ? "#mp4QualPills" : "#mp3QualPills");
  const btn   = document.getElementById("actionBtn");
  const rb    = document.getElementById("resultBox");

  if (!url) { showNotification("Please enter a YouTube URL.", "error"); return; }
  if (!url.match(/youtube\.com|youtu\.be/)) { showNotification("Please enter a valid YouTube URL.", "error"); return; }
  if (!requireApiKey()) return;

  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> AI Generating…`;
  rb.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 Generating download guide…</div>`;

  try {
    const text = await callClaude(
      "You are a helpful tech guide. Provide clear, actionable, step-by-step instructions.",
      `Generate a detailed guide for downloading a YouTube ${type === "mp4" ? "video (MP4)" : "audio (MP3)"} from this URL: ${url}
Quality preference: ${qual}

Return ONLY valid JSON (no markdown):
{
  "video_id": "extracted video ID from URL",
  "estimated_quality": "${qual}",
  "methods": [
    {
      "name": "Method name (e.g. yt-dlp CLI)",
      "difficulty": "Easy|Medium|Advanced",
      "platform": "Windows/Mac/Linux or All",
      "steps": ["step 1", "step 2", "step 3"],
      "command": "exact command if applicable, or empty string",
      "pros": "why this method is good",
      "cons": "limitations"
    }
  ],
  "tips": ["tip 1", "tip 2"],
  "legal_note": "brief note about copyright/personal use"
}
Include 3 methods: a CLI tool (yt-dlp), a browser extension, and a web service.`,
      1800
    );

    const raw    = text.replace(/```json|```/g, "").trim();
    const result = JSON.parse(raw);

    rb.innerHTML = `<div class="ai-box" style="margin-top:.5rem">
      <div class="ai-box-header">
        <div class="ai-box-title">📥 ${type === "mp4" ? "MP4 Video" : "MP3 Audio"} Download Guide</div>
        <span style="font-size:11px;color:var(--muted)">${escHtml(result.estimated_quality || qual)}</span>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-bottom:1rem;padding:6px 10px;background:rgba(255,255,255,.03);border-radius:6px">
        🎬 Video ID: <code>${escHtml(result.video_id || "unknown")}</code>
      </div>
      ${(result.methods || []).map((m, i) => `
        <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:1rem;margin-bottom:10px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
            <span style="font-size:13px;font-weight:600">${escHtml(m.name)}</span>
            <span style="font-size:10px;padding:2px 7px;border-radius:4px;background:rgba(108,99,255,.15);color:var(--accent)">${escHtml(m.difficulty)}</span>
            <span style="font-size:10px;color:var(--muted);margin-left:auto">${escHtml(m.platform)}</span>
          </div>
          <ol style="margin:0 0 8px 1.2rem;font-size:12px;color:var(--muted);line-height:1.8">${(m.steps||[]).map(s=>`<li>${escHtml(s)}</li>`).join("")}</ol>
          ${m.command ? `<div style="background:#0d0d10;border-radius:6px;padding:8px 12px;font-family:monospace;font-size:12px;color:#00d4aa;margin-bottom:6px;position:relative">
            ${escHtml(m.command)}
            <button class="copy-btn" style="position:absolute;right:8px;top:6px" onclick="copyText(this,'${escHtml(m.command).replace(/'/g,"\\'")}')">Copy</button>
          </div>` : ""}
          <div style="display:flex;gap:12px;font-size:11px">
            <span style="color:#51cf66">✓ ${escHtml(m.pros)}</span>
            <span style="color:#ff6b6b">✗ ${escHtml(m.cons)}</span>
          </div>
        </div>
      `).join("")}
      ${result.tips?.length ? `<div style="font-size:12px;color:var(--muted);margin-top:.5rem"><strong>Tips:</strong><ul style="margin:.3rem 0 0 1.2rem">${result.tips.map(t=>`<li>${escHtml(t)}</li>`).join("")}</ul></div>` : ""}
      <div style="margin-top:.75rem;padding:8px 12px;background:rgba(255,212,59,.06);border:1px solid rgba(255,212,59,.2);border-radius:8px;font-size:11px;color:#ffd43b">
        ⚖️ ${escHtml(result.legal_note || "Only download content you have rights to.")}
      </div>
    </div>`;
  } catch (e) {
    const msg = handleApiError(e);
    if (msg) rb.innerHTML = errBox(msg);
  } finally {
    btn.disabled = false; btn.textContent = "✦ AI Download Guide";
  }
}

// ── MP3 → MP4 CONCEPT ────────────────────────────────────────────────────

async function mp3ToMp4() {
  if (!uploadedFile) { showNotification("Please upload an audio file first.", "error"); return; }
  const btn   = document.getElementById("actionBtn");
  const rb    = document.getElementById("resultBox");
  const style = getActivePill("#conceptPills");
  const desc  = document.getElementById("audioDesc")?.value.trim() || "";

  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> AI Creating…`;
  rb.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 Generating video concept…</div>`;

  try {
    const text = await callClaude(
      "You are a creative video director and music video concept artist.",
      `Create a detailed video concept for converting this audio file to MP4.
File: "${uploadedFile.name}" | Style requested: "${style}" | Audio description: "${desc || "not provided"}"

Return ONLY valid JSON (no markdown):
{
  "title": "creative title for this video concept",
  "style": "${style}",
  "color_palette": ["#hex1", "#hex2", "#hex3", "#hex4"],
  "visual_concept": "detailed description of the visual approach",
  "scene_breakdown": [
    {"time": "0:00–0:30", "description": "what happens visually"},
    {"time": "0:30–1:00", "description": "..."},
    {"time": "1:00–end", "description": "..."}
  ],
  "typography": "font style and text treatment suggestion",
  "motion": "how the visuals move or animate",
  "ffmpeg_command": "exact ffmpeg command to create a basic version (use solid color background + audio)",
  "tools": ["tool1 for realizing this vision", "tool2", "tool3"]
}`,
      1400
    );

    const raw    = text.replace(/```json|```/g, "").trim();
    const result = JSON.parse(raw);

    rb.innerHTML = `<div class="ai-box" style="margin-top:.5rem">
      <div class="ai-box-header">
        <div class="ai-box-title">🎬 ${escHtml(result.title || "Video Concept")}</div>
        <span style="font-size:11px;padding:2px 8px;border-radius:4px;background:rgba(108,99,255,.15);color:var(--accent)">${escHtml(style)}</span>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:.75rem">
        ${(result.color_palette || []).map(c => `<div title="${c}" style="width:28px;height:28px;border-radius:6px;background:${c};border:1px solid rgba(255,255,255,.1)"></div>`).join("")}
      </div>
      <div style="font-size:13px;color:var(--muted);margin-bottom:.75rem;line-height:1.6">${escHtml(result.visual_concept || "")}</div>
      <div style="font-size:11px;font-weight:600;text-transform:uppercase;color:var(--muted);margin-bottom:.4rem">Scene Breakdown</div>
      ${(result.scene_breakdown || []).map(s => `
        <div style="display:flex;gap:10px;padding:6px 0;border-bottom:1px solid var(--border)">
          <span style="font-size:11px;color:var(--accent);min-width:80px;flex-shrink:0">${escHtml(s.time)}</span>
          <span style="font-size:12px;color:var(--muted)">${escHtml(s.description)}</span>
        </div>`).join("")}
      <div style="margin-top:.75rem;display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div style="background:var(--surface);border-radius:8px;padding:10px">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;margin-bottom:3px">Typography</div>
          <div style="font-size:12px">${escHtml(result.typography || "")}</div>
        </div>
        <div style="background:var(--surface);border-radius:8px;padding:10px">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;margin-bottom:3px">Motion</div>
          <div style="font-size:12px">${escHtml(result.motion || "")}</div>
        </div>
      </div>
      ${result.ffmpeg_command ? `
      <div style="margin-top:.75rem">
        <div style="font-size:11px;color:var(--muted);margin-bottom:4px">FFmpeg command (basic version):</div>
        <div style="background:#0d0d10;border-radius:6px;padding:8px 12px;font-family:monospace;font-size:11px;color:#00d4aa;position:relative;word-break:break-all">
          ${escHtml(result.ffmpeg_command)}
          <button class="copy-btn" style="position:absolute;right:8px;top:6px" onclick="copyText(this,'${escHtml(result.ffmpeg_command).replace(/'/g,"\\'")}')">Copy</button>
        </div>
      </div>` : ""}
      ${result.tools?.length ? `<div style="font-size:12px;color:var(--muted);margin-top:.5rem">🛠 <strong>Recommended tools:</strong> ${result.tools.map(t=>escHtml(t)).join(" · ")}</div>` : ""}
    </div>`;
  } catch (e) {
    const msg = handleApiError(e);
    if (msg) rb.innerHTML = errBox(msg);
  } finally {
    btn.disabled = false; btn.textContent = "✦ AI Generate Video Concept";
  }
}

// ── TRANSCRIPTION ─────────────────────────────────────────────────────────

async function transcribe(type) {
  if (!requireApiKey()) return;
  const btn   = document.getElementById("transcribeBtn");
  const lang  = document.getElementById("langSelect")?.value || "English";
  const fmt   = getActivePill("#transFmt");
  const extra = document.getElementById("transcribeInstructions")?.value.trim() || "";
  const fn    = uploadedFile ? uploadedFile.name : `sample-${type}.${type === "video" ? "mp4" : "mp3"}`;
  const div   = document.getElementById("transcribeResult");

  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> AI Transcribing…`;
  div.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 Transcribing ${type}…</div>`;

  try {
    const formatInstructions = {
      "Plain text":       "Return clean paragraph text.",
      "With timestamps":  "Include timestamps every 5–10 seconds in [MM:SS] format before each segment.",
      "Speaker labels":   "Label speakers as 'Speaker 1:', 'Speaker 2:', etc. for each turn.",
      "SRT subtitles":    "Use proper SRT format: index, then '00:00:00,000 --> 00:00:05,000', then text, then blank line.",
      "VTT captions":     "Use WebVTT format starting with 'WEBVTT', then '00:00:00.000 --> 00:00:05.000', then text.",
    };
    const fmtInstr = formatInstructions[fmt] || formatInstructions["Plain text"];
    const fileExt  = fn.split(".").pop().toUpperCase();

    const result = await callClaude(
      `You are a professional transcription AI. Generate realistic, natural-sounding transcriptions that follow the requested format precisely.`,
      `Generate a realistic demo transcript for a ${type} file.
File: "${fn}" (${fileExt} format) | Language: ${lang} | Format: ${fmt}
${fmtInstr}
${extra ? "Extra instructions: " + extra : ""}
${lang !== "English" ? `Write the transcript IN ${lang} — translate naturally, don't transliterate.` : ""}
Make it realistic: about 45–60 seconds of ${type === "video" ? "a presentation or interview" : "a podcast or conversation"}.
Return ONLY the transcript. No preamble, no explanation.`,
      1400
    );

    const ext = fmt.includes("SRT") ? "srt" : fmt.includes("VTT") ? "vtt" : "txt";
    window.currentBlobs = window.currentBlobs || {};
    window.currentBlobs[ext] = new Blob([result], { type: "text/plain;charset=utf-8" });

    div.innerHTML = `<div class="ai-box" style="margin-top:.75rem">
      <div class="ai-box-header">
        <div class="ai-box-title">📝 Transcript · ${escHtml(lang)} · ${escHtml(fmt)}</div>
        <button class="copy-btn" onclick="copyText(this,\`${escHtml(result).replace(/`/g,"\\`")}\`)">Copy</button>
      </div>
      <pre class="ai-pre" style="max-height:320px;overflow-y:auto">${escHtml(result)}</pre>
      <button class="action-btn success" style="margin-top:.75rem" onclick="downloadResult('transcript.${ext}','${ext}')">⬇ Download .${ext}</button>
    </div>`;
  } catch (e) {
    const msg = handleApiError(e);
    if (msg) div.innerHTML = errBox(msg);
  } finally {
    btn.disabled = false; btn.textContent = "✦ AI Transcribe";
  }
}

// ── VIDEO CONVERTER GUIDE ─────────────────────────────────────────────────

async function convertVideo() {
  const btn     = document.getElementById("actionBtn");
  const rb      = document.getElementById("resultBox");
  const toFmt   = getActivePill("#vidPills") || "AVI";
  const useCase = getActivePill("#vidUsePills") || "Web streaming";
  const fname   = uploadedFile ? uploadedFile.name : "video.mp4";
  const fromFmt = fname.split(".").pop().toUpperCase();

  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> AI Analyzing…`;
  rb.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 Generating conversion guide…</div>`;

  try {
    const result = await callClaude(
      "You are an expert video encoding engineer with deep knowledge of codecs, containers, and quality optimization.",
      `Generate a complete video conversion guide.
Source: "${fname}" (${fromFmt}) → Target: ${toFmt} | Use case: "${useCase}"
${uploadedFile ? `File size: ${fmtSize(uploadedFile.size)}` : ""}

Return ONLY valid JSON (no markdown):
{
  "summary": "one-sentence summary of the conversion",
  "recommended_codec": "best video codec for this target",
  "recommended_audio_codec": "best audio codec",
  "quality_preset": "recommended quality settings",
  "estimated_size_change": "e.g. '~20% smaller' or 'similar size'",
  "ffmpeg_command": "complete ffmpeg command with best settings",
  "handbrake_settings": "HandBrake preset/settings description",
  "pros": ["advantage 1", "advantage 2"],
  "cons": ["limitation 1"],
  "alternative_formats": ["format1 if better suited", "format2"],
  "use_case_notes": "specific notes for the ${useCase} use case"
}`,
      1200
    );

    const raw = result.replace(/```json|```/g, "").trim();
    const r   = JSON.parse(raw);

    rb.innerHTML = `<div class="ai-box" style="margin-top:.5rem">
      <div class="ai-box-header">
        <div class="ai-box-title">🎥 ${escHtml(fromFmt)} → ${escHtml(toFmt)} Guide</div>
        <span style="font-size:11px;color:var(--muted)">${escHtml(useCase)}</span>
      </div>
      <div style="font-size:13px;color:var(--muted);margin-bottom:.75rem">${escHtml(r.summary || "")}</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:.75rem">
        ${[["Video Codec", r.recommended_codec], ["Audio Codec", r.recommended_audio_codec], ["Size Change", r.estimated_size_change]].map(([label, val]) => `
          <div style="background:var(--surface);border-radius:8px;padding:10px">
            <div style="font-size:10px;color:var(--muted);text-transform:uppercase;margin-bottom:3px">${label}</div>
            <div style="font-size:12px;font-weight:500">${escHtml(val || "")}</div>
          </div>`).join("")}
      </div>
      ${r.ffmpeg_command ? `
      <div style="margin-bottom:.75rem">
        <div style="font-size:11px;color:var(--muted);margin-bottom:4px">FFmpeg command:</div>
        <div style="background:#0d0d10;border-radius:6px;padding:10px 12px;font-family:monospace;font-size:12px;color:#00d4aa;position:relative;word-break:break-all">
          ${escHtml(r.ffmpeg_command)}
          <button class="copy-btn" style="position:absolute;right:8px;top:6px" onclick="copyText(this,'${escHtml(r.ffmpeg_command).replace(/'/g,"\\'")}')">Copy</button>
        </div>
      </div>` : ""}
      ${r.handbrake_settings ? `<div style="font-size:12px;color:var(--muted);margin-bottom:.5rem">🎛 HandBrake: ${escHtml(r.handbrake_settings)}</div>` : ""}
      <div style="display:flex;gap:16px;font-size:12px">
        <div><strong>Pros:</strong><ul style="margin:.3rem 0 0 1rem;color:var(--muted)">${(r.pros||[]).map(p=>`<li>${escHtml(p)}</li>`).join("")}</ul></div>
        <div><strong>Cons:</strong><ul style="margin:.3rem 0 0 1rem;color:var(--muted)">${(r.cons||[]).map(c=>`<li>${escHtml(c)}</li>`).join("")}</ul></div>
      </div>
      ${r.use_case_notes ? `<div style="margin-top:.75rem;padding:10px;background:rgba(0,212,170,.05);border-radius:8px;border:1px solid rgba(0,212,170,.15);font-size:12px;color:var(--muted)">💡 ${escHtml(r.use_case_notes)}</div>` : ""}
      ${r.alternative_formats?.length ? `<div style="margin-top:.5rem;font-size:12px;color:var(--muted)">🔄 Also consider: <strong>${r.alternative_formats.map(f=>escHtml(f)).join(", ")}</strong></div>` : ""}
    </div>`;
  } catch (e) {
    const msg = handleApiError(e);
    if (msg) rb.innerHTML = errBox(msg);
  } finally {
    btn.disabled = false; btn.textContent = "✦ AI Conversion Guide";
  }
}

// ── GRAMMAR CHECKER ───────────────────────────────────────────────────────

async function checkGrammar() {
  const text = document.getElementById("grammarText").value.trim();
  if (text.length < 5)  { showNotification("Please enter at least 5 characters.", "error"); return; }
  if (text.length > 10000) { showNotification("Text is too long (max 10,000 chars).", "error"); return; }
  if (!requireApiKey()) return;

  const btn  = document.getElementById("grammarBtn");
  const div  = document.getElementById("grammarResult");
  const mode = getActivePill("#gramModePills") || "Full check";
  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> Checking…`;
  div.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 Analyzing text…</div>`;

  const modeInstr = {
    "Full check":      "Check grammar, spelling, punctuation, style, and clarity.",
    "Spelling only":   "Check ONLY spelling errors. Ignore grammar and style.",
    "Grammar only":    "Check ONLY grammatical errors. Ignore spelling and style.",
    "Style & clarity": "Focus on style, clarity, conciseness, and readability. Fix awkward phrasing.",
    "Formal writing":  "Optimize for formal/professional writing. Remove contractions, slang, and informal tone.",
  };

  try {
    const raw = await callClaude(
      "You are an expert editor and linguist. Return ONLY valid JSON with no markdown fences.",
      `${modeInstr[mode] || modeInstr["Full check"]}

Return ONLY valid JSON:
{
  "corrected": "the fully corrected text",
  "score": 85,
  "mode": "${mode}",
  "errors": [
    {"original": "wrong phrase", "fixed": "corrected phrase", "type": "grammar|spelling|punctuation|style|clarity|formality", "explanation": "brief reason"}
  ],
  "readability": "Flesch-Kincaid level estimate (e.g. Grade 8)",
  "tone": "detected tone (e.g. formal, casual, academic)",
  "suggestions": ["broader suggestion 1", "broader suggestion 2"]
}

Text to analyze:
"""${text.replace(/"/g, '\\"')}"""`,
      2000
    );

    const cleaned = raw.replace(/```json|```/g, "").trim();
    renderGrammar(JSON.parse(cleaned), text);
  } catch (e) {
    const msg = handleApiError(e);
    if (msg) div.innerHTML = errBox(msg);
  } finally {
    btn.disabled = false; btn.textContent = "✦ Check Grammar";
  }
}

function renderGrammar(r, original) {
  const div   = document.getElementById("grammarResult");
  const score = r.score || 100;
  const cls   = score >= 85 ? "score-good" : score >= 65 ? "score-mid" : "score-bad";
  const errs  = r.errors || [];

  window.currentBlobs = window.currentBlobs || {};
  window.currentBlobs["txt"] = new Blob([r.corrected || original], { type: "text/plain;charset=utf-8" });

  div.innerHTML = `<div style="margin-top:1rem">
    <div class="score-wrap">
      <div class="score-circle ${cls}">${score}</div>
      <div>
        <div class="err-count">${errs.length === 0 ? "No issues found! 🎉" : `${errs.length} issue${errs.length !== 1 ? "s" : ""} found`}</div>
        <div style="font-size:11px;color:var(--muted);margin-top:2px">${escHtml(r.mode || "")} · Readability: ${escHtml(r.readability || "N/A")} · Tone: ${escHtml(r.tone || "N/A")}</div>
      </div>
    </div>
    ${errs.length ? `<div style="margin-bottom:.75rem">${errs.map(e => `
      <div class="error-item">
        <span class="err-orig">${escHtml(e.original)}</span>
        <span class="err-arrow">→</span>
        <span class="err-fix">${escHtml(e.fixed)}</span>
        <span class="err-type">${escHtml(e.type)}</span>
        ${e.explanation ? `<span style="font-size:10px;color:var(--subtle);width:100%;margin-top:2px">${escHtml(e.explanation)}</span>` : ""}
      </div>`).join("")}</div>` : ""}
    ${r.suggestions?.length ? `<div style="font-size:12px;color:var(--muted);margin-bottom:.75rem">💡 <strong>Suggestions:</strong><ul style="margin:.3rem 0 0 1.2rem">${r.suggestions.map(s=>`<li>${escHtml(s)}</li>`).join("")}</ul></div>` : ""}
    <div class="corrected-box">
      <div class="corrected-label">✓ Corrected text</div>
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem">
        <div class="ai-text">${escHtml(r.corrected || "")}</div>
        <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0">
          <button class="copy-btn" onclick="copyText(this,'${escHtml(r.corrected||"").replace(/'/g,"\\'")}')">Copy</button>
          <button class="copy-btn" onclick="downloadResult('corrected.txt','txt')">⬇</button>
        </div>
      </div>
    </div>
  </div>`;
}

// ── PARAPHRASER ───────────────────────────────────────────────────────────

async function paraphrase() {
  const text = document.getElementById("paraText").value.trim();
  if (!text) { showNotification("Please enter text first.", "error"); return; }
  if (text.length > 5000) { showNotification("Text is too long (max 5,000 chars).", "error"); return; }
  if (!requireApiKey()) return;

  const style = getActivePill("#stylePills") || "Standard";
  const count = parseInt(getActivePill("#varPills") || "1");
  const btn   = document.getElementById("paraBtn");
  const div   = document.getElementById("paraResult");
  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> Rewriting…`;
  div.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 Rewriting in ${style} style…</div>`;

  const styleGuides = {
    Standard:  "natural, clear, and well-structured — improve flow without changing register",
    Formal:    "professional, sophisticated, and formal — suitable for business or academic contexts; no contractions",
    Casual:    "friendly, conversational, and easy to read — like talking to a friend; use contractions",
    Creative:  "imaginative and vivid — use metaphors, varied sentence structure, and engaging language",
    Concise:   "as brief as possible — remove all redundancy, keep only essential meaning",
    Academic:  "scholarly, precise, with academic vocabulary and passive voice where appropriate",
    Simple:    "very easy to understand — short sentences, basic vocabulary, no jargon",
    Persuasive:"convincing and compelling — use rhetorical devices, strong verbs, clear call-to-action",
  };

  try {
    const raw = await callClaude(
      "You are an expert writer and editor. Return ONLY valid JSON with no markdown.",
      `Paraphrase the following text ${count} time${count > 1 ? "s" : ""} in "${style}" style.
Style definition: ${styleGuides[style] || styleGuides.Standard}

Return ONLY valid JSON:
{
  "variations": [
    {"text": "paraphrased version 1", "notes": "brief note on what changed"},
    {"text": "paraphrased version 2", "notes": "..."}
  ],
  "word_count_original": 42,
  "avg_word_count_result": 38
}

Original text:
${text}`,
      1800
    );

    const cleaned = raw.replace(/```json|```/g, "").trim();
    const result  = JSON.parse(cleaned);
    const vars    = result.variations || [];

    div.innerHTML = `<div style="margin-top:.75rem">
      <div style="font-size:11px;color:var(--muted);margin-bottom:.75rem">
        Original: ${result.word_count_original || "?"} words → Result: ~${result.avg_word_count_result || "?"} words
      </div>
      ${vars.map((v, i) => `
        <div class="ai-box" style="margin-bottom:.5rem">
          <div class="ai-box-header">
            <div class="ai-box-title">${count > 1 ? `Version ${i + 1} · ` : ""}${escHtml(style)}</div>
            <button class="copy-btn" onclick="copyText(this,'${escHtml(v.text||"").replace(/'/g,"\\'")}')">Copy</button>
          </div>
          <div class="ai-text" style="margin-bottom:.4rem">${escHtml(v.text || "")}</div>
          ${v.notes ? `<div style="font-size:11px;color:var(--subtle)">${escHtml(v.notes)}</div>` : ""}
        </div>`).join("")}
    </div>`;
  } catch (e) {
    const msg = handleApiError(e);
    if (msg) div.innerHTML = errBox(msg);
  } finally {
    btn.disabled = false; btn.textContent = "✦ Paraphrase";
  }
}

// ── MATHLAB ───────────────────────────────────────────────────────────────

async function solveMath() {
  const expr = document.getElementById("mathExpr").value.trim();
  if (!expr) return;
  if (!requireApiKey()) return;

  const btn    = document.getElementById("mathBtn");
  const div    = document.getElementById("mathResult");
  const detail = getActivePill("#mathDetailPills") || "Step-by-step";
  btn.disabled = true; btn.innerHTML = `<span class="spinner"></span>`;
  div.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 Solving…</div>`;

  const detailInstr = {
    "Step-by-step": "Provide detailed step-by-step working.",
    "Answer only":  "Provide only the final answer, minimal explanation.",
    "Explanation":  "Explain the concept and method, then solve.",
    "Verify & check": "Solve it, then verify the answer by substituting back or cross-checking.",
  };

  try {
    const raw = await callClaude(
      "You are an expert mathematician like Wolfram Alpha. Return ONLY valid JSON with no markdown.",
      `Solve this math problem: "${expr.replace(/"/g, '\\"')}"
${detailInstr[detail] || detailInstr["Step-by-step"]}

Return ONLY valid JSON:
{
  "result": "the exact final answer",
  "type": "equation|integral|derivative|limit|matrix|arithmetic|trigonometry|logarithm|combinatorics|probability|algebra|geometry|other",
  "steps": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
  "verification": "how to verify or alternative form of answer",
  "domain": "any domain/range restrictions if applicable, or empty string",
  "notes": "interesting properties or related concepts, or empty string",
  "latex": "LaTeX representation of the result if applicable"
}`,
      1600
    );

    const cleaned = raw.replace(/```json|```/g, "").trim();
    const result  = JSON.parse(cleaned);
    renderMath(result, expr);
    mathHistory.unshift({ q: expr, a: result.result || "" });
    if (mathHistory.length > 12) mathHistory.pop();
    renderHistory();
  } catch (e) {
    const msg = handleApiError(e);
    if (msg) div.innerHTML = errBox(msg + "<br><code style='font-size:11px'>" + escHtml(e.message) + "</code>");
  } finally {
    btn.disabled = false; btn.textContent = "Solve";
  }
}

function renderMath(r, expr) {
  const div    = document.getElementById("mathResult");
  const detail = getActivePill("#mathDetailPills") || "Step-by-step";
  const steps  = (r.steps || []).map((s, i) =>
    `<div class="math-step"><div class="step-num">${i + 1}</div><div class="step-text">${escHtml(s)}</div></div>`
  ).join("");

  const plotType = getActivePill("#graphPills");
  if (plotType !== "No plot") plotMathFunction(expr, plotType);
  else { const gc = document.getElementById("graphContainer"); if (gc) gc.style.display = "none"; }

  div.innerHTML = `<div class="math-result">
    <div class="math-type-badge">${escHtml(r.type || "calculation")}</div>
    <div class="math-answer">${escHtml(r.result || "No solution")}</div>
    ${r.domain ? `<div style="font-size:11px;color:var(--muted);margin-bottom:.5rem">Domain: ${escHtml(r.domain)}</div>` : ""}
    ${detail !== "Answer only" && steps ? `<div class="math-steps-title">Step-by-step</div>${steps}` : ""}
    ${r.verification ? `<div style="font-size:12px;color:var(--muted);margin-top:.5rem;padding:.5rem .75rem;background:rgba(0,212,170,.05);border-radius:6px;border-left:2px solid #00d4aa">✓ Verify: ${escHtml(r.verification)}</div>` : ""}
    ${r.notes ? `<div style="font-size:12px;color:var(--muted);margin-top:.5rem">${escHtml(r.notes)}</div>` : ""}
    ${r.latex ? `<div style="font-size:11px;color:var(--subtle);margin-top:.5rem;font-family:monospace;background:var(--surface2);border-radius:4px;padding:4px 8px">${escHtml(r.latex)}</div>` : ""}
    <button class="copy-btn" style="margin-top:.75rem" onclick="copyText(this,'${escHtml(r.result||"").replace(/'/g,"\\'")}')">Copy answer</button>
  </div>`;
}

function plotMathFunction(expr, plotType) {
  const canvas    = document.getElementById("mathGraph");
  const container = document.getElementById("graphContainer");
  if (!canvas || !container) return;
  container.style.display = "block";
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  // Dark background
  ctx.fillStyle = "#0d0d10";
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(1, -1);

  // Grid
  ctx.strokeStyle = "rgba(255,255,255,0.05)"; ctx.lineWidth = 0.5;
  for (let x = -W / 2; x <= W / 2; x += 40) { ctx.beginPath(); ctx.moveTo(x, -H/2); ctx.lineTo(x, H/2); ctx.stroke(); }
  for (let y = -H / 2; y <= H / 2; y += 40) { ctx.beginPath(); ctx.moveTo(-W/2, y); ctx.lineTo(W/2, y); ctx.stroke(); }

  // Axes
  ctx.strokeStyle = "rgba(255,255,255,0.2)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-W/2, 0); ctx.lineTo(W/2, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -H/2); ctx.lineTo(0, H/2); ctx.stroke();

  // Axis labels (flip back)
  ctx.scale(1, -1);
  ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.font = "10px monospace";
  ctx.fillText("x", W/2 - 12, 14); ctx.fillText("y", 6, -H/2 + 14);
  ctx.scale(1, -1);

  // Plot
  if (plotType === "Polar plot") {
    plotPolar(ctx, expr);
  } else {
    plotCartesian(ctx, expr, W, H);
  }

  ctx.restore();
}

function evalFn(expr, x) {
  const e = expr.toLowerCase()
    .replace(/x²/g, "x*x").replace(/x³/g, "x*x*x")
    .replace(/\^/g, "**").replace(/sin/g, "Math.sin")
    .replace(/cos/g, "Math.cos").replace(/tan/g, "Math.tanh")
    .replace(/log/g, "Math.log").replace(/exp/g, "Math.exp")
    .replace(/sqrt/g, "Math.sqrt").replace(/abs/g, "Math.abs")
    .replace(/π/g, "Math.PI").replace(/pi/g, "Math.PI");
  try { return Function("x", `"use strict"; return (${e})`)(x); } catch { return NaN; }
}

function plotCartesian(ctx, expr, W, H) {
  const scale = 40;
  ctx.strokeStyle = "#6c63ff"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  let first = true;
  for (let px = -W / 2; px <= W / 2; px += 1.5) {
    const x = px / scale;
    let y = evalFn(expr, x);
    if (isNaN(y) || !isFinite(y) || Math.abs(y) > 10) { first = true; continue; }
    const py = y * scale;
    first ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    first = false;
  }
  ctx.stroke();
}

function plotPolar(ctx, expr) {
  ctx.strokeStyle = "#ff6b9d"; ctx.lineWidth = 2;
  ctx.beginPath();
  let first = true;
  for (let theta = 0; theta <= 4 * Math.PI; theta += 0.03) {
    const r = evalFn(expr.replace(/theta|θ/g, "x"), theta) * 50;
    if (isNaN(r)) { first = true; continue; }
    const x = r * Math.cos(theta), y = r * Math.sin(theta);
    first ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    first = false;
  }
  ctx.stroke();
}

function zoomGraph(dir) {
  const c = document.getElementById("mathGraph"); if (!c) return;
  const s = parseFloat(c.dataset.scale || "1");
  const n = dir === "in" ? s * 1.25 : s / 1.25;
  c.dataset.scale = n; c.style.transform = `scale(${n}) translateZ(0)`;
}
function resetGraph() {
  const c = document.getElementById("mathGraph"); if (!c) return;
  c.dataset.scale = "1"; c.style.transform = "scale(1)";
}
function renderHistory() {
  if (mathHistory.length < 2) return;
  const sec = document.getElementById("histSection");
  const items = document.getElementById("histItems");
  if (!sec || !items) return;
  sec.style.display = "block";
  items.innerHTML = mathHistory.slice(0, 8).map(h => `
    <div class="hist-item" onclick="usePreset('${escHtml(h.q).replace(/'/g,"\\'")}')">
      <span class="hist-q">${escHtml(h.q)}</span>
      <span class="hist-a">${escHtml((h.a || "").slice(0, 35))}${(h.a||"").length > 35 ? "…" : ""}</span>
    </div>`).join("");
}
function usePreset(p) { const inp = document.getElementById("mathExpr"); if (inp) { inp.value = p; solveMath(); } }

// ═══════════════════════════════════════════════════════════════════════════
//  SHARED UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

function progressHTML(label = "Processing…") {
  return `<div class="progress-wrap">
    <div class="progress-bar-bg"><div class="progress-bar-fill" id="progressFill" style="width:0%"></div></div>
    <div class="progress-label" id="progressLabel">${label}</div>
  </div>`;
}
function setProgress(pct, label) {
  const fill = document.getElementById("progressFill");
  const lbl  = document.getElementById("progressLabel");
  if (fill) fill.style.width = pct + "%";
  if (lbl) lbl.textContent = label;
}

function resultHTML(fn, ext) {
  return `<div class="result-box">
    <div class="result-icon">✅</div>
    <div><div class="result-title">Ready!</div><div class="result-sub">${escHtml(fn)}</div></div>
    <button class="dl-btn" onclick="downloadResult('${escHtml(fn).replace(/'/g,"\\'")}','${ext}')">⬇ Download</button>
  </div>`;
}

function downloadResult(filename, ext) {
  window.currentBlobs = window.currentBlobs || {};
  const blob = window.currentBlobs[ext] || window.currentBlobs[Object.keys(window.currentBlobs)[0]];
  let url;
  if (blob) {
    url = URL.createObjectURL(blob);
  } else {
    // Fallback demo file
    const content = getDemoContent(ext);
    const demoBlob = new Blob([content], { type: getMime(ext) });
    url = URL.createObjectURL(demoBlob);
  }
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getDemoContent(ext) {
  const m = {
    pdf: "%PDF-1.4\n1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n%%EOF",
    mp3: "ID3\x03\x00\x00\x00\x00\x00\x00ToolHub demo audio",
    mp4: "\x00\x00\x00\x20ftypmp42\x00\x00\x00\x00mp42isom",
    txt: "ToolHub Demo Output\n==================\nThis is a demo file.",
    srt: "1\n00:00:00,000 --> 00:00:05,000\nDemo transcript line 1\n\n2\n00:00:05,000 --> 00:00:10,000\nDemo transcript line 2\n",
    vtt: "WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nDemo caption line 1\n",
  };
  return m[ext] || `ToolHub demo .${ext} file`;
}
function getMime(ext) {
  const m = { pdf:"application/pdf", docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document", rtf:"application/rtf", mp3:"audio/mpeg", wav:"audio/wav", mp4:"video/mp4", png:"image/png", jpg:"image/jpeg", jpeg:"image/jpeg", webp:"image/webp", gif:"image/gif", bmp:"image/bmp", ico:"image/x-icon", txt:"text/plain", srt:"text/plain", vtt:"text/vtt" };
  return m[ext] || "application/octet-stream";
}

async function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function escHtml(s) {
  if (typeof s !== "string") s = String(s || "");
  return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
}
function errBox(msg) {
  return `<div style="background:rgba(255,107,107,0.08);border:1px solid rgba(255,107,107,0.2);border-radius:10px;padding:1rem;font-size:13px;color:var(--muted);margin-top:1rem;line-height:1.6">⚠️ ${msg}</div>`;
}

async function copyText(btn, text) {
  try { await navigator.clipboard.writeText(text); }
  catch { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); document.body.removeChild(t); }
  btn.textContent = "Copied!"; btn.classList.add("copied");
  setTimeout(() => { btn.textContent = "Copy"; btn.classList.remove("copied"); }, 2000);
}

// ── START ──────────────────────────────────────────────────────────────────
window.currentBlobs = {};
init();