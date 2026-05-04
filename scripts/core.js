// ── CORE CONFIGURATION & UTILITIES ──────────────────────────────────────────

// Global configuration
const MODEL = "claude-sonnet-4-20250514";

// Tool definitions
const TOOLS = [
  {id:"word-to-pdf",label:"Word to PDF",icon:"W→P",cat:"document",color:"#6c63ff",bg:"rgba(108,99,255,0.12)",desc:"Convert .doc/.docx files to PDF instantly"},
  {id:"pdf-to-word",label:"PDF to Word",icon:"P→W",cat:"document",color:"#ff6b9d",bg:"rgba(255,107,157,0.12)",desc:"Extract editable Word docs from PDFs"},
  {id:"pdf-editable",label:"Make PDF Editable",icon:"✎P",cat:"document",color:"#00d4aa",bg:"rgba(0,212,170,0.12)",desc:"Add form fields & enable editing in PDFs"},
  {id:"remove-bg",label:"Remove Background",icon:"✂BG",cat:"image",color:"#ffa94d",bg:"rgba(255,169,77,0.12)",desc:"AI-powered background remover for any image"},
  {id:"yt-mp4",label:"YouTube → MP4",icon:"▶4",cat:"video",color:"#ff6b6b",bg:"rgba(255,107,107,0.12)",desc:"Download YouTube videos as MP4"},
  {id:"yt-mp3",label:"YouTube → MP3",icon:"▶3",cat:"audio",color:"#ffd43b",bg:"rgba(255,212,59,0.12)",desc:"Extract audio from YouTube as MP3"},
  {id:"img-convert",label:"Image Converter",icon:"IMG",cat:"image",color:"#51cf66",bg:"rgba(81,207,102,0.12)",desc:"Convert between PNG, JPG, WEBP, AVIF & more"},
  {id:"mp4-to-mp3",label:"MP4 to MP3",icon:"4→3",cat:"audio",color:"#cc5de8",bg:"rgba(204,93,232,0.12)",desc:"Extract audio track from any video file"},
  {id:"mp3-to-mp4",label:"MP3 to MP4",icon:"3→4",cat:"video",color:"#6c63ff",bg:"rgba(108,99,255,0.12)",desc:"Wrap audio into a slideshow video"},
  {id:"mp4-transcribe",label:"Video Transcriber",icon:"V→T",cat:"video",color:"#00d4aa",bg:"rgba(0,212,170,0.12)",desc:"AI transcription for video files"},
  {id:"mp3-transcribe",label:"Audio Transcriber",icon:"A→T",cat:"audio",color:"#ff6b9d",bg:"rgba(255,107,157,0.12)",desc:"AI transcription for audio files"},
  {id:"mp4-convert",label:"Video Converter",icon:"VID",cat:"video",color:"#ffa94d",bg:"rgba(255,169,77,0.12)",desc:"Convert video to AVI, MOV, MKV, WEBM & more"},
  {id:"grammar",label:"Grammar Checker",icon:"G✓",cat:"text",color:"#51cf66",bg:"rgba(81,207,102,0.12)",desc:"AI-powered grammar & spelling correction"},
  {id:"paraphrase",label:"Paraphraser",icon:"↺T",cat:"text",color:"#ffd43b",bg:"rgba(255,212,59,0.12)",desc:"Rewrite text in 7 different styles with AI"},
  {id:"mathlab",label:"MathLab",icon:"∑",cat:"math",color:"#6c63ff",bg:"rgba(108,99,255,0.12)",desc:"Solve equations, integrals, derivatives & more"},
];

// Categories
const CATS = ["all","document","image","audio","video","text","math"];
const CAT_LABELS = {all:"All Tools",document:"📄 Documents",image:"🖼️ Images",audio:"🎵 Audio",video:"🎬 Video",text:"✍️ Text",math:"🔢 Math"};

// Global state
let activeCat = "all";
let activeTool = null;
let mathHistory = [];
let uploadedFile = null;
let apiKey = localStorage.getItem('anthropic_api_key') || '';
let userPrefs = JSON.parse(localStorage.getItem('user_prefs') || '{}');
let conversionHistory = JSON.parse(localStorage.getItem('conversion_history') || '[]');
let searchTimeout;

// ── API KEY MANAGEMENT ─────────────────────────────────────────────────────
function showApiKeyDialog(){
  const modal = document.createElement('div');
  modal.className = 'api-key-modal';
  modal.innerHTML = `
    <div class="modal-backdrop" onclick="closeApiKeyDialog()"></div>
    <div class="modal-content">
      <h3>🔑 API Key Required</h3>
      <p>Enter your Anthropic API key to use AI features (Grammar, Paraphraser, MathLab, Transcribers):</p>
      <input type="password" id="apiKeyInput" placeholder="sk-ant-..." value="${apiKey}">
      <div class="modal-buttons">
        <button class="secondary-btn" onclick="closeApiKeyDialog()">Cancel</button>
        <button class="primary-btn" onclick="saveApiKey()">Save Key</button>
      </div>
      <div class="api-key-help">
        <small>Get your API key from <a href="https://console.anthropic.com" target="_blank">console.anthropic.com</a></small>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  document.getElementById('apiKeyInput').focus();
}

function closeApiKeyDialog(){
  const modal = document.querySelector('.api-key-modal');
  if(modal) modal.remove();
}

function saveApiKey(){
  const input = document.getElementById('apiKeyInput');
  const key = input.value.trim();
  
  if(!key){
    alert('Please enter a valid API key');
    return;
  }
  
  if(!key.startsWith('sk-ant-')){
    alert('Invalid API key format. Anthropic keys start with "sk-ant-"');
    return;
  }
  
  apiKey = key;
  localStorage.setItem('anthropic_api_key', key);
  closeApiKeyDialog();
  
  showNotification('API key saved successfully!', 'success');
}

function checkApiKey(){
  if(!apiKey && ['grammar', 'paraphrase', 'mathlab', 'mp4-transcribe', 'mp3-transcribe'].includes(activeTool)){
    showApiKeyDialog();
    return false;
  }
  return true;
}

// ── USER PREFERENCES ───────────────────────────────────────────────────────
function savePreference(key, value){
  userPrefs[key] = value;
  localStorage.setItem('user_prefs', JSON.stringify(userPrefs));
}

function getPreference(key, defaultValue = null){
  return userPrefs[key] !== undefined ? userPrefs[key] : defaultValue;
}

function showPreferencesDialog(){
  const modal = document.createElement('div');
  modal.className = 'api-key-modal';
  modal.innerHTML = `
    <div class="modal-backdrop" onclick="closePreferencesDialog()"></div>
    <div class="modal-content" style="max-width:500px">
      <h3>⚙️ Preferences</h3>
      <div class="preference-item">
        <label class="preference-label">Default file size limit (MB)</label>
        <input type="number" id="fileSizeLimit" min="1" max="100" value="${getPreference('fileSizeLimit', 50)}">
      </div>
      <div class="preference-item">
        <label class="preference-label">Theme</label>
        <select id="themeSelect">
          <option value="dark" ${getPreference('theme', 'dark') === 'dark' ? 'selected' : ''}>Dark</option>
          <option value="light" ${getPreference('theme', 'dark') === 'light' ? 'selected' : ''}>Light</option>
        </select>
      </div>
      <div class="preference-item">
        <label class="preference-label">Auto-save history</label>
        <input type="checkbox" id="autoSaveHistory" ${getPreference('autoSaveHistory', true) ? 'checked' : ''}>
      </div>
      <div class="preference-item">
        <label class="preference-label">Show notifications</label>
        <input type="checkbox" id="showNotifications" ${getPreference('showNotifications', true) ? 'checked' : ''}>
      </div>
      <div class="preference-item">
        <label class="preference-label">Default language for transcription</label>
        <select id="defaultTranscriptionLang">
          ${["English","Filipino / Tagalog","Spanish","French","German","Japanese","Korean","Mandarin Chinese","Arabic","Hindi","Portuguese","Italian","Russian"].map(l=>`<option value="${l}" ${getPreference('defaultTranscriptionLang', 'English') === l ? 'selected' : ''}>${l}</option>`).join("")}
        </select>
      </div>
      <div class="modal-buttons">
        <button class="secondary-btn" onclick="closePreferencesDialog()">Cancel</button>
        <button class="secondary-btn" onclick="resetPreferences()">Reset</button>
        <button class="primary-btn" onclick="savePreferences()">Save</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function closePreferencesDialog(){
  const modal = document.querySelector('.api-key-modal');
  if(modal) modal.remove();
}

function savePreferences(){
  const fileSizeLimit = parseInt(document.getElementById('fileSizeLimit').value);
  const theme = document.getElementById('themeSelect').value;
  const autoSaveHistory = document.getElementById('autoSaveHistory').checked;
  const showNotifications = document.getElementById('showNotifications').checked;
  const defaultTranscriptionLang = document.getElementById('defaultTranscriptionLang').value;
  
  savePreference('fileSizeLimit', fileSizeLimit);
  savePreference('theme', theme);
  savePreference('autoSaveHistory', autoSaveHistory);
  savePreference('showNotifications', showNotifications);
  savePreference('defaultTranscriptionLang', defaultTranscriptionLang);
  
  if(theme !== getPreference('theme', 'dark')){
    applyTheme(theme);
  }
  
  closePreferencesDialog();
  showNotification('Preferences saved successfully!', 'success');
}

function resetPreferences(){
  if(confirm('Are you sure you want to reset all preferences to default values?')){
    userPrefs = {};
    localStorage.setItem('user_prefs', JSON.stringify(userPrefs));
    closePreferencesDialog();
    showNotification('Preferences reset to defaults', 'info');
  }
}

function applyTheme(theme){
  if(!document.body) return;
  
  if(theme === 'light'){
    document.body.classList.add('light-theme');
  } else {
    document.body.classList.remove('light-theme');
  }
}

function loadPreferences(){
  const theme = getPreference('theme', 'dark');
  applyTheme(theme);
  
  const defaultLang = getPreference('defaultTranscriptionLang', 'English');
  document.querySelectorAll('#langSelect').forEach(select => {
    select.value = defaultLang;
  });
}

// ── CONVERSION HISTORY ─────────────────────────────────────────────────────
function addToHistory(type, description, filename, size = 0){
  const entry = {
    id: Date.now(),
    type: type,
    description: description,
    filename: filename,
    size: size,
    timestamp: new Date().toISOString(),
    tool: activeTool
  };
  
  conversionHistory.unshift(entry);
  
  if(conversionHistory.length > 50){
    conversionHistory = conversionHistory.slice(0, 50);
  }
  
  localStorage.setItem('conversion_history', JSON.stringify(conversionHistory));
}

function getHistory(){
  return conversionHistory;
}

function clearHistory(){
  conversionHistory = [];
  localStorage.setItem('conversion_history', JSON.stringify(conversionHistory));
  showNotification('History cleared', 'info');
}

// ── VALIDATION & ERROR HANDLING ─────────────────────────────────────────────
function validateFile(file, allowedTypes, maxSizeMB = null){
  const errors = [];
  
  if(!file){
    errors.push("Please select a file");
    return { valid: false, errors };
  }
  
  if(maxSizeMB === null){
    maxSizeMB = getPreference('fileSizeLimit', 50);
  }
  
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if(file.size > maxSizeBytes){
    errors.push(`File size exceeds ${maxSizeMB}MB limit (current: ${fmtSize(file.size)})`);
  }
  
  if(allowedTypes && allowedTypes.length > 0){
    const fileExt = '.' + file.name.split('.').pop().toLowerCase();
    if(!allowedTypes.includes(fileExt) && !allowedTypes.includes('*')){
      errors.push(`Invalid file type. Allowed: ${allowedTypes.join(', ')}`);
    }
  }
  
  return { valid: errors.length === 0, errors };
}

function validateYouTubeUrl(url){
  if(!url || typeof url !== 'string'){
    return { valid: false, error: "Please enter a YouTube URL" };
  }
  
  const patterns = [
    /^https?:\/\/(www\.)?youtube\.com\/watch\?v=[\w-]+/,
    /^https?:\/\/(www\.)?youtu\.be\/[\w-]+/,
    /^https?:\/\/(www\.)?youtube\.com\/embed\/[\w-]+/
  ];
  
  const isValid = patterns.some(pattern => pattern.test(url));
  
  if(!isValid){
    return { valid: false, error: "Please enter a valid YouTube URL" };
  }
  
  return { valid: true };
}

function validateTextInput(text, minLength = 1, maxLength = 50000){
  const errors = [];
  
  if(typeof text !== 'string'){
    errors.push("Invalid text input");
    return { valid: false, errors };
  }
  
  if(text.length < minLength){
    errors.push(`Text must be at least ${minLength} characters long`);
  }
  
  if(text.length > maxLength){
    errors.push(`Text exceeds ${maxLength} character limit`);
  }
  
  return { valid: errors.length === 0, errors };
}

function handleApiError(error, context = "API call"){
  console.error(`${context} error:`, error);
  
  let message = "An unexpected error occurred";
  
  if(error.name === 'TypeError' && error.message.includes('fetch')){
    message = "Network error. Please check your internet connection.";
  } else if(error.status === 401){
    message = "Invalid API key. Please check your Anthropic API key.";
  } else if(error.status === 429){
    message = "Rate limit exceeded. Please try again in a moment.";
  } else if(error.status === 400){
    message = "Invalid request. Please check your input and try again.";
  } else if(error.status >= 500){
    message = "Server error. Please try again later.";
  }
  
  return message;
}

async function retryOperation(operation, maxRetries = 3, delayMs = 1000){
  let lastError;
  
  for(let attempt = 1; attempt <= maxRetries; attempt++){
    try {
      return await operation();
    } catch(error){
      lastError = error;
      
      if(attempt === maxRetries){
        break;
      }
      
      if(error.status === 401 || error.status === 403){
        break;
      }
      
      const delay = delayMs * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
}

// ── UPLOAD HANDLING ────────────────────────────────────────────────────────
function ev(e){e.preventDefault();e.currentTarget.classList.add("drag")}
function el(e){e.currentTarget.classList.remove("drag")}
function ed(e){
  e.preventDefault();e.currentTarget.classList.remove("drag");
  const f=e.dataTransfer.files[0];if(f)handleFile(f);
}

function handleFile(f){
  if(!f)return;
  
  showUploadProgress(f.name);
  
  let allowedTypes = [];
  if(activeTool === "word-to-pdf") allowedTypes = [".doc", ".docx"];
  else if(activeTool === "pdf-to-word" || activeTool === "pdf-editable") allowedTypes = [".pdf"];
  else if(activeTool === "remove-bg" || activeTool === "img-convert") allowedTypes = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".tiff", ".avif", ".ico"];
  else if(activeTool === "mp4-to-mp3" || activeTool === "mp4-convert" || activeTool === "mp4-transcribe") allowedTypes = [".mp4", ".mov", ".avi", ".mkv", ".webm", ".flv", ".wmv"];
  else if(activeTool === "mp3-to-mp4" || activeTool === "mp3-transcribe") allowedTypes = [".mp3", ".wav", ".aac", ".flac"];
  else allowedTypes = ["*"];
  
  simulateUploadProgress(f, allowedTypes);
}

function showUploadProgress(fileName){
  const uploadZone = document.getElementById("uploadZone");
  if(!uploadZone) return;
  
  uploadZone.innerHTML = `
    <div class="upload-progress">
      <div class="upload-progress-icon">📤</div>
      <div class="upload-progress-label">Uploading ${fileName}...</div>
      <div class="progress-bar-bg">
        <div class="progress-bar-fill" id="uploadProgressFill" style="width:0%"></div>
      </div>
      <div class="upload-progress-label" id="uploadProgressLabel">0%</div>
    </div>
  `;
}

function simulateUploadProgress(file, allowedTypes){
  let progress = 0;
  const progressFill = document.getElementById("uploadProgressFill");
  const progressLabel = document.getElementById("uploadProgressLabel");
  
  const interval = setInterval(() => {
    progress += Math.random() * 15 + 5;
    if(progress > 90) progress = 90;
    
    if(progressFill) progressFill.style.width = progress + "%";
    if(progressLabel) progressLabel.textContent = Math.round(progress) + "%";
  }, 100);
  
  setTimeout(() => {
    clearInterval(interval);
    
    if(progressFill) progressFill.style.width = "100%";
    if(progressLabel) progressLabel.textContent = "100%";
    
    const validation = validateFile(file, allowedTypes);
    if(!validation.valid){
      showNotification(validation.errors.join(", "), "error");
      resetUploadZone();
      return;
    }
    
    uploadedFile = file;
    
    const uploadZone = document.getElementById("uploadZone");
    if(uploadZone){
      uploadZone.innerHTML = `
        <div class="upload-success">
          <div class="upload-success-icon">✅</div>
          <div class="upload-success-label">${file.name}</div>
          <div class="upload-success-size">${fmtSize(file.size)}</div>
        </div>
      `;
    }
    
    showNotification(`File "${file.name}" uploaded successfully (${fmtSize(file.size)})`, "success");
    addToHistory('upload', 'File upload', file.name, file.size);
    
  }, 800);
}

function resetUploadZone(){
  const uploadZone = document.getElementById("uploadZone");
  if(!uploadZone) return;
  
  uploadZone.innerHTML = `
    <div class="uz-icon">📂</div>
    <div class="uz-label" id="uzLabel">Drop file here</div>
    <div class="uz-hint" id="uzHint">Drag & drop or click to browse</div>
    <span class="uz-file" id="uzFile" style="display:none"><span class="uz-file-name" id="uzFileName"></span></span>
  `;
}

// ── COMMON UTILITIES ───────────────────────────────────────────────────────
function fmtSize(b){
  if(b<1024)return b+"B";
  if(b<1048576)return(b/1024).toFixed(1)+"KB";
  return(b/1048576).toFixed(1)+"MB";
}

function escHtml(s){
  if(typeof s!=="string")s=String(s||"");
  return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
}

function errBox(msg){
  return `<div style="background:rgba(255,107,107,0.08);border:1px solid rgba(255,107,107,0.2);border-radius:10px;padding:1rem;font-size:13px;color:var(--muted);margin-top:1rem">⚠️ ${msg}</div>`;
}

function validationErrorsBox(errors){
  return `<div style="background:rgba(255,169,77,0.08);border:1px solid rgba(255,169,77,0.2);border-radius:10px;padding:1rem;font-size:13px;color:var(--muted);margin-top:1rem">
    <strong>Validation issues:</strong><ul style="margin:0.5rem 0 0 1.5rem">${errors.map(e=>`<li>${e}</li>`).join('')}</ul>
  </div>`;
}

function showNotification(message, type = 'info'){
  if(!getPreference('showNotifications', true)){
    return;
  }
  
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.classList.add('show');
  }, 100);
  
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

async function copyText(btn, text){
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent="Copied!";btn.classList.add("copied");
    setTimeout(()=>{btn.textContent="Copy";btn.classList.remove("copied");},2000);
  } catch(e){
    const ta=document.createElement("textarea");ta.value=text;
    document.body.appendChild(ta);ta.select();document.execCommand("copy");
    document.body.removeChild(ta);
    btn.textContent="Copied!";setTimeout(()=>btn.textContent="Copy",2000);
  }
}

// ── UI COMPONENTS ─────────────────────────────────────────────────────────
function selectPill(el, sel){
  document.querySelectorAll(sel+" .pill").forEach(p=>p.classList.remove("active"));
  el.classList.add("active");
}

function getActivePill(sel){
  const a=document.querySelector(sel+" .pill.active");
  return a?a.textContent:"";
}

function progressHTML(label="Analyzing file…"){
  return `<div class="progress-wrap">
    <div class="progress-bar-bg"><div class="progress-bar-fill" id="progressFill"></div></div>
    <div class="progress-label" id="progressLabel">${label}</div>
  </div>`;
}

function resultHTML(fn,ext){
  return `<div class="result-box">
    <div class="result-icon">✅</div>
    <div><div class="result-title">Ready!</div><div class="result-sub">${fn}</div></div>
    <button class="dl-btn" onclick="downloadDemo('${fn.replace(/'/g,"\\'")}','${ext}')">⬇ Download</button>
  </div>`;
}

// ── MAIN FUNCTIONS ─────────────────────────────────────────────────────────
function openTool(id){ 
  activeTool=id; 
  uploadedFile=null; 
  renderAll(); 
  window.scrollTo({top:0,behavior:'smooth'}); 
}

function filterTools(){ 
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    activeTool=null; renderAll(); 
  }, 300);
}

function clearSearch(){ 
  document.getElementById("searchInput").value=""; 
}

function init(){
  loadPreferences();
  
  const nav = document.getElementById("nav");
  CATS.forEach(c=>{
    const btn = document.createElement("button");
    btn.className = "nav-tab" + (c===activeCat?" active":"");
    btn.textContent = CAT_LABELS[c];
    btn.dataset.cat = c;
    btn.onclick = ()=>{ activeCat=c; activeTool=null; clearSearch(); renderAll(); };
    nav.appendChild(btn);
  });
  renderAll();
}

function renderAll(){
  document.querySelectorAll(".nav-tab").forEach(b=>b.classList.toggle("active",b.dataset.cat===activeCat));
  const q = document.getElementById("searchInput").value.toLowerCase();
  const filtered = TOOLS.filter(t=>
    (activeCat==="all"||t.cat===activeCat) &&
    (!q || t.label.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q))
  );
  const grid = document.getElementById("grid");
  const empty = document.getElementById("emptyState");
  const panel = document.getElementById("panelWrap");
  const count = document.getElementById("toolCount");

  if(activeTool){
    grid.style.display="none";empty.style.display="none";
    count.style.display="none";panel.style.display="block";
    renderPanel();
  } else {
    panel.style.display="none";
    if(filtered.length===0){
      grid.style.display="none";empty.style.display="block";count.style.display="none";
    } else {
      grid.style.display="grid";empty.style.display="none";count.style.display="block";
      count.innerHTML = `<strong>${filtered.length}</strong> tool${filtered.length!==1?"s":""} available`;
      grid.innerHTML = filtered.map(t=>`
        <div class="card" onclick="openTool('${t.id}')"
          style="--card-color:${t.color};--card-bg:${t.bg};--card-glow:${t.bg}">
          <div class="card-header">
            <div class="card-icon" style="background:${t.bg};color:${t.color}">${t.icon}</div>
            <div>
              <div class="card-name">${t.label}</div>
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

function renderPanel(){
  const t = TOOLS.find(x=>x.id===activeTool);
  if(!t)return;
  const panel = document.getElementById("panelWrap");
  panel.innerHTML = `
    <button class="back-btn" onclick="activeTool=null;renderAll()">← Back to all tools</button>
    <div class="panel-card">
      <div class="panel-head">
        <div class="panel-icon" style="background:${t.bg};color:${t.color}">${t.icon}</div>
        <div>
          <div class="panel-title">${t.label}</div>
          <div class="panel-desc">${t.desc}</div>
        </div>
      </div>
      <div id="toolBody">${getToolHTML(t)}</div>
      <div class="notice">
        ⚠️ File conversions are UI demos — no server upload needed.
        <strong>Grammar Checker, Paraphraser, MathLab & Transcribers</strong> use real Claude AI.
      </div>
    </div>
  `;
  setTimeout(()=>attachToolJS(t.id),50);
}

// Tool HTML registry - individual tool scripts register their HTML generators
const toolHTMLGenerators = {};
const toolJSAttachers = {};

function registerToolHTML(toolId, generator){
  toolHTMLGenerators[toolId] = generator;
}

function registerToolJSAttacher(toolId, attacher){
  toolJSAttachers[toolId] = attacher;
}

function getToolHTML(tool){
  if(toolHTMLGenerators[tool.id]){
    return toolHTMLGenerators[tool.id](tool);
  }
  return `<div style="text-align:center;padding:4rem 2rem;color:var(--muted)">
    <div style="font-size:48px;opacity:0.3;margin-bottom:1rem">🚧</div>
    <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:18px">Coming soon</div>
  </div>`;
}

function attachToolJS(toolId){
  if(toolJSAttachers[toolId]){
    toolJSAttachers[toolId](toolId);
  }
  console.log(`Loading JS for tool: ${toolId}`);
}

// ── START ─────────────────────────────────────────────────────────────────
if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
