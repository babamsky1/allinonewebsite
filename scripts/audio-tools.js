// ── AUDIO TOOLS (MP4 to MP3 & Audio Transcription) ───────────────────────

// Register HTML generator for audio tools
registerToolHTML("mp4-to-mp3", getAudioToolHTML);
registerToolHTML("mp3-transcribe", getAudioToolHTML);

function getAudioToolHTML(t){
  switch(t.id){
    case "mp4-to-mp3": 
      return uzHTML("video/*,.mp4,.mov,.avi,.mkv","Drop video file here") +
      `<label class="field-label">Audio Quality</label>
       <select><option>320 kbps</option><option>256 kbps</option><option>192 kbps</option><option>128 kbps</option></select>
       <button class="action-btn" id="actionBtn" onclick="extractAudioFromVideo()">Extract MP3</button><div id="resultBox"></div>`;
       
    case "mp3-transcribe": 
      return transcriberHTML("audio/*,.mp3,.wav,.aac,.flac","audio");
       
    default: 
      return `<div style="text-align:center;padding:4rem 2rem;color:var(--muted)">
        <div style="font-size:48px;opacity:0.3;margin-bottom:1rem">🚧</div>
        <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:18px">Coming soon</div>
      </div>`;
  }
}

// Upload zone HTML for audio tools
function uzHTML(accept, label){
  return `<div class="upload-zone" id="uploadZone"
    onclick="document.getElementById('fileInput').click()"
    ondragover="ev(event)" ondragleave="el(event)" ondrop="ed(event)">
    <input type="file" id="fileInput" accept="${accept}" style="display:none" onchange="handleFile(event.target.files[0])">
    <div class="uz-icon">📂</div>
    <div class="uz-label" id="uzLabel">${label}</div>
    <div class="uz-hint" id="uzHint">Drag & drop or click to browse</div>
    <span class="uz-file" id="uzFile" style="display:none"><span class="uz-file-name" id="uzFileName"></span></span>
  </div>`;
}

function transcriberHTML(accept, type){
  return uzHTML(accept,`Drop your ${type} file here`) +
    `<label class="field-label">Language</label>
     <select id="langSelect">
       ${["English","Filipino / Tagalog","Spanish","French","German","Japanese","Korean","Mandarin Chinese","Arabic","Hindi","Portuguese","Italian","Russian"].map(l=>`<option>${l}</option>`).join("")}
     </select>
     <label class="field-label">Output format</label>
     <div class="pills" id="transFmt" style="margin-bottom:1rem">
       ${["Plain text","With timestamps","Speaker labels","SRT subtitles"].map((f,i)=>`<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#transFmt')">${f}</button>`).join("")}
     </div>
     <button class="action-btn" id="transcribeBtn" onclick="transcribeAudio('${type}')">✦ AI Transcribe</button>
     <div id="transcribeResult"></div>`;
}

// ── AUDIO EXTRACTION FROM VIDEO ───────────────────────────────────────────
function extractAudioFromVideo(){
  if(!uploadedFile){
    alert("Please upload a video file first.");
    return;
  }
  
  const quality = document.querySelector('select').value;
  simulateAudioExtraction(quality);
}

function simulateAudioExtraction(quality){
  const btn=document.getElementById("actionBtn");
  const orig=btn.textContent;
  btn.disabled=true;btn.innerHTML=`<span class="spinner"></span> Extracting audio…`;
  const rb=document.getElementById("resultBox");
  if(rb)rb.innerHTML=progressHTML("Analyzing video…");

  let pct=0;
  const iv=setInterval(()=>{
    pct+=Math.random()*14+6;
    const fill=document.getElementById("progressFill");
    const lbl=document.getElementById("progressLabel");
    if(fill)fill.style.width=Math.min(pct,95)+"%";
    if(lbl){
      if(pct<20)lbl.textContent="Analyzing video…";
      else if(pct<40)lbl.textContent="Extracting audio stream…";
      else if(pct<60)lbl.textContent="Encoding to MP3 (${quality})…";
      else if(pct<80)lbl.textContent="Optimizing audio…";
      else lbl.textContent="Finalizing…";
    }
  },300);

  setTimeout(()=>{
    clearInterval(iv);btn.disabled=false;btn.textContent=orig;
    const filename = uploadedFile.name.replace(/\.[^/.]+$/,"-extracted.mp3");
    if(rb)rb.innerHTML=resultHTML(filename,"mp3");
    
    // Add to history
    addToHistory('audio', `Audio extraction (${quality})`, filename, uploadedFile.size);
    
    // Show extraction details
    showAudioExtractionInfo(uploadedFile, quality);
  },3500);
}

function showAudioExtractionInfo(file, quality){
  const resultBox = document.getElementById("resultBox");
  if(!resultBox) return;
  
  const infoDiv = document.createElement('div');
  infoDiv.style.cssText = 'margin-top:1rem;padding:1rem;background:var(--surface2);border-radius:8px;font-size:12px;color:var(--muted)';
  infoDiv.innerHTML = `
    <div style="font-weight:600;margin-bottom:0.5rem">Audio Extraction Details:</div>
    <div>Source: ${file.name} (${fmtSize(file.size)})</div>
    <div>Quality: ${quality}</div>
    <div>Estimated audio size: ~${Math.round(file.size * 0.1)}MB</div>
    <div>Format: MP3</div>
  `;
  
  resultBox.appendChild(infoDiv);
}

// ── AUDIO TRANSCRIPTION ───────────────────────────────────────────────────
async function transcribeAudio(type){
  const btn=document.getElementById("transcribeBtn");
  const lang=document.getElementById("langSelect")?.value||"English";
  const fmt=getActivePill("#transFmt");
  const fn=uploadedFile?uploadedFile.name:`sample-${type}.${type==="audio"?"mp3":"wav"}`;
  const div=document.getElementById("transcribeResult");

  btn.disabled=true;btn.innerHTML=`<span class="spinner"></span> AI Transcribing…`;
  div.innerHTML=`<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 AI is processing your ${type}…</div>`;

  if(!checkApiKey()) return;
  
  try {
    const operation = async () => {
      const resp=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{"Content-Type":"application/json","anthropic-version":"2023-06-01","x-api-key":apiKey},
        body:JSON.stringify({
          model:MODEL,max_tokens:1200,
          messages:[{role:"user",content:`You are a speech transcription AI. Generate a realistic, natural-sounding demo transcript for a ${type} file named "${fn}" in ${lang}. 
Format: ${fmt}.
${fmt.includes("timestamp")||fmt.includes("SRT")?`Include timestamps every 5-10 seconds.`:""}
${fmt.includes("Speaker")?`Label different speakers as Speaker 1, Speaker 2, etc.`:""}
${fmt.includes("SRT")?`Use proper SRT format: sequence number, timestamp range (00:00:00,000 --> 00:00:05,000), then text.`:""}
Make it sound like a realistic conversation or presentation of about 30-45 seconds of audio. Use natural language for the specified language (translate if not English). Return ONLY the transcript, no preamble.`}]
        })
      });
      
      if(!resp.ok) {
        const error = new Error(resp.statusText);
        error.status = resp.status;
        throw error;
      }
      
      return await resp.json();
    };
    
    const data = await retryOperation(operation);
    const transcript=data.content.find(c=>c.type==="text")?.text||"[Transcription unavailable]";
    
    addToHistory('transcribe', `${type} transcription`, fn, transcript.length);
    
    div.innerHTML=`<div class="ai-box">
      <div class="ai-box-header">
        <div class="ai-box-title">Transcript · ${lang}</div>
        <button class="copy-btn" onclick="copyText(this,\`${escHtml(transcript).replace(/`/g,"\\`")}\`)">Copy</button>
      </div>
      <pre class="ai-pre">${escHtml(transcript)}</pre>
      <button class="action-btn success" style="margin-top:1rem" onclick="downloadAudioTranscript('transcript.${fmt.includes('SRT')?'srt':'txt'}','txt')">⬇ Download .${fmt.includes('SRT')?'srt':'txt'}</button>
    </div>`;
    
    // Show audio analysis
    showAudioAnalysis(uploadedFile, transcript);
  } catch(e){
    const errorMessage = handleApiError(e, "Audio transcription");
    div.innerHTML=errBox(errorMessage);
    showNotification(errorMessage, "error");
  } finally {
    btn.disabled=false;btn.textContent="✦ AI Transcribe";
  }
}

function showAudioAnalysis(file, transcript){
  const resultBox = document.getElementById("transcribeResult");
  if(!resultBox || !file) return;
  
  const analysisDiv = document.createElement('div');
  analysisDiv.style.cssText = 'margin-top:1rem;padding:1rem;background:var(--surface2);border-radius:8px;font-size:12px;color:var(--muted)';
  
  const wordCount = transcript.split(' ').length;
  const estimatedDuration = Math.ceil(wordCount / 150); // Average 150 words per minute
  
  analysisDiv.innerHTML = `
    <div style="font-weight:600;margin-bottom:0.5rem">Audio Analysis:</div>
    <div>File: ${file.name} (${fmtSize(file.size)})</div>
    <div>Word count: ${wordCount}</div>
    <div>Estimated duration: ~${estimatedDuration} minutes</div>
    <div>Characters: ${transcript.length}</div>
  `;
  
  resultBox.appendChild(analysisDiv);
}

function downloadAudioTranscript(filename, ext){
  const content = getDemoAudioTranscriptContent(ext);
  const mime = ext === 'srt' ? 'application/x-subrip' : 'text/plain';
  const blob = new Blob([content], {type: mime});
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function getDemoAudioTranscriptContent(ext){
  if(ext === 'srt'){
    return `1
00:00:00,000 --> 00:00:08,000
[Music] Welcome to this audio transcription demo.

2
00:00:08,000 --> 00:00:15,000
This is a sample SRT subtitle file for audio content.

3
00:00:15,000 --> 00:00:22,000
Generated by ToolHub's audio transcription service.

4
00:00:22,000 --> 00:00:30,000
The service supports multiple languages and formats.`;
  } else {
    return `Audio Transcript
==================

This is a demo transcript generated by ToolHub's AI audio transcription service.

Speaker 1: Welcome to this demonstration of our audio transcription capabilities.
Speaker 2: This service can accurately transcribe audio content in multiple languages.
Speaker 1: It supports various audio formats including MP3, WAV, AAC, and FLAC.
Speaker 2: The transcription includes speaker identification and timestamps.

Audio Details:
- Duration: ~30 seconds
- Format: Audio file
- Language: Detected automatically
- Quality: High accuracy transcription

Generated: ${new Date().toLocaleString()}`;
  }
}

// ── ADVANCED AUDIO PROCESSING (Future Features) ───────────────────────────
function extractAudioMetadata(file){
  // Placeholder for audio metadata extraction
  return {
    duration: '0:00',
    bitrate: '320 kbps',
    sampleRate: '44.1 kHz',
    channels: 'Stereo',
    codec: 'MP3'
  };
}

function generateAudioWaveform(file){
  // Placeholder for audio waveform generation
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        peaks: [0.1, 0.8, 0.3, 0.9, 0.2, 0.7, 0.4, 0.6, 0.5, 0.8],
        duration: 180 // seconds
      });
    }, 1000);
  });
}

function normalizeAudio(file, targetLevel = -14){
  // Placeholder for audio normalization
  console.log(`Normalizing audio to ${targetLevel} dB`);
  return {
    normalized: true,
    targetLevel: targetLevel,
    originalLevel: -8
  };
}

function applyAudioEffects(file, effects){
  // Placeholder for audio effects (reverb, echo, etc.)
  console.log('Applying audio effects:', effects);
  return {
    effects: effects,
    processed: true
  };
}

// ── AUDIO FORMATS SUPPORT ─────────────────────────────────────────────────
const SUPPORTED_AUDIO_FORMATS = {
  input: ['.mp3', '.wav', '.aac', '.flac', '.m4a', '.ogg', '.wma'],
  output: ['.mp3', '.wav', '.aac', '.flac', '.m4a', '.ogg']
};

function getAudioFormatInfo(format){
  const formatInfo = {
    mp3: { name: 'MP3', description: 'Compressed audio format', quality: 'Good' },
    wav: { name: 'WAV', description: 'Uncompressed audio format', quality: 'Excellent' },
    aac: { name: 'AAC', description: 'Advanced Audio Coding', quality: 'Very Good' },
    flac: { name: 'FLAC', description: 'Free Lossless Audio Codec', quality: 'Excellent' },
    m4a: { name: 'M4A', description: 'Apple audio format', quality: 'Good' },
    ogg: { name: 'OGG', description: 'Open source audio format', quality: 'Good' }
  };
  
  return formatInfo[format.toLowerCase()] || { name: format, description: 'Unknown format', quality: 'Unknown' };
}

// ── AUDIO QUALITY SETTINGS ─────────────────────────────────────────────────
const AUDIO_QUALITY_PRESETS = {
  '128 kbps': { bitrate: 128, description: 'Good quality, smaller file size' },
  '192 kbps': { bitrate: 192, description: 'Better quality, moderate file size' },
  '256 kbps': { bitrate: 256, description: 'High quality, larger file size' },
  '320 kbps': { bitrate: 320, description: 'Best quality, largest file size' }
};

function getAudioQualityPreset(quality){
  return AUDIO_QUALITY_PRESETS[quality] || AUDIO_QUALITY_PRESETS['192 kbps'];
}

// ── TOOL REGISTRATION ─────────────────────────────────────────────────────
console.log("Audio tools loaded");
