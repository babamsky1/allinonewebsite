// ── VIDEO TOOLS (YouTube Downloaders & Video Conversion) ─────────────────

// Register HTML generator for video tools
registerToolHTML("yt-mp4", getVideoToolHTML);
registerToolHTML("yt-mp3", getVideoToolHTML);
registerToolHTML("mp4-convert", getVideoToolHTML);
registerToolHTML("mp3-to-mp4", getVideoToolHTML);
registerToolHTML("mp4-transcribe", getVideoToolHTML);

function getVideoToolHTML(t){
  switch(t.id){
    case "yt-mp4": 
      return `
        <label class="field-label">YouTube URL</label>
        <div class="url-wrap"><span class="url-icon">🔗</span><input type="url" id="ytUrl" placeholder="https://youtube.com/watch?v=..."></div>
        <label class="field-label">Quality</label>
        <select><option>1080p (Full HD)</option><option>720p (HD)</option><option>480p</option><option>360p</option><option>240p</option></select>
        <button class="action-btn" id="actionBtn" onclick="downloadYouTubeVideo('mp4')">Download MP4</button><div id="resultBox"></div>`;
        
    case "yt-mp3": 
      return `
        <label class="field-label">YouTube URL</label>
        <div class="url-wrap"><span class="url-icon">🔗</span><input type="url" id="ytUrl" placeholder="https://youtube.com/watch?v=..."></div>
        <label class="field-label">Audio Quality</label>
        <select><option>320 kbps (Best)</option><option>256 kbps</option><option>192 kbps</option><option>128 kbps</option></select>
        <button class="action-btn" id="actionBtn" onclick="downloadYouTubeVideo('mp3')">Extract MP3</button><div id="resultBox"></div>`;
        
    case "mp4-convert": 
      return uzHTML("video/*,.mp4,.mov,.avi,.mkv","Drop video file here") +
      `<label class="field-label">Convert to</label>
       <div class="pills" id="vidPills">
         ${["AVI","MOV","MKV","WEBM","FLV","WMV","3GP","M4V","TS"].map((f,i)=>`<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#vidPills');updateVidBtn()">${f}</button>`).join("")}
       </div>
       <button class="action-btn" id="vidBtn" onclick="convertVideo()">Convert to AVI</button><div id="resultBox"></div>`;
       
    case "mp3-to-mp4": 
      return uzHTML("audio/*,.mp3,.wav,.aac,.flac","Drop audio file here") +
      `<label class="field-label">Background</label>
       <div class="pills" id="bgStylePills">
         ${["Black","White","Waveform Animation","Album Art","Gradient"].map((b,i)=>`<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#bgStylePills')">${b}</button>`).join("")}
       </div>
       <button class="action-btn" id="actionBtn" onclick="convertAudioToVideo()">Create Video</button><div id="resultBox"></div>`;
       
    case "mp4-transcribe": 
      return transcriberHTML("video/*,.mp4,.mov,.avi,.mkv","video");
       
    default: 
      return `<div style="text-align:center;padding:4rem 2rem;color:var(--muted)">
        <div style="font-size:48px;opacity:0.3;margin-bottom:1rem">🚧</div>
        <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:18px">Coming soon</div>
      </div>`;
  }
}

// Upload zone HTML for video tools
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
     <button class="action-btn" id="transcribeBtn" onclick="transcribeVideo('${type}')">✦ AI Transcribe</button>
     <div id="transcribeResult"></div>`;
}

// ── YOUTUBE DOWNLOAD FUNCTIONS ─────────────────────────────────────────────
function downloadYouTubeVideo(format){
  const url=document.getElementById("ytUrl")?.value.trim();
  
  // Validate YouTube URL
  const validation = validateYouTubeUrl(url);
  if(!validation.valid){
    showNotification(validation.error, "error");
    return;
  }
  
  simulateYouTubeDownload(format);
}

function simulateYouTubeDownload(format){
  const btn=document.getElementById("actionBtn");
  const orig=btn.textContent;
  btn.disabled=true;btn.innerHTML=`<span class="spinner"></span> Downloading…`;
  const rb=document.getElementById("resultBox");
  if(rb)rb.innerHTML=progressHTML("Fetching video info…");
  
  let pct=0;
  const iv=setInterval(()=>{
    pct+=Math.random()*10+4;
    const fill=document.getElementById("progressFill");
    const lbl=document.getElementById("progressLabel");
    if(fill)fill.style.width=Math.min(pct,92)+"%";
    if(lbl){
      if(pct<25)lbl.textContent="Fetching video info…";
      else if(pct<55)lbl.textContent="Downloading stream…";
      else lbl.textContent=`Converting to .${format}…`;
    }
  },400);
  
  setTimeout(()=>{
    clearInterval(iv);btn.disabled=false;btn.textContent=orig;
    const filename = `youtube-video.${format}`;
    if(rb)rb.innerHTML=resultHTML(filename,format);
    
    // Add to history
    addToHistory('video', `YouTube download (${format})`, filename, 0);
    
    // Extract video ID for display
    const url = document.getElementById("ytUrl")?.value.trim();
    const videoId = extractYouTubeVideoId(url);
    if(videoId){
      showVideoInfo(videoId);
    }
  },4500);
}

function extractYouTubeVideoId(url){
  const patterns = [
    /youtube\.com\/watch\?v=([\w-]+)/,
    /youtu\.be\/([\w-]+)/,
    /youtube\.com\/embed\/([\w-]+)/
  ];
  
  for(const pattern of patterns){
    const match = url.match(pattern);
    if(match) return match[1];
  }
  return null;
}

function showVideoInfo(videoId){
  // This would normally fetch video metadata from YouTube API
  // For demo purposes, we'll show a placeholder
  const resultBox = document.getElementById("resultBox");
  if(!resultBox) return;
  
  const infoDiv = document.createElement('div');
  infoDiv.style.cssText = 'margin-top:1rem;padding:1rem;background:var(--surface2);border-radius:8px;font-size:12px;color:var(--muted)';
  infoDiv.innerHTML = `
    <div style="font-weight:600;margin-bottom:0.5rem">Video Information:</div>
    <div>Video ID: ${videoId}</div>
    <div>Duration: ~3:45</div>
    <div>Quality: Selected</div>
  `;
  
  resultBox.appendChild(infoDiv);
}

// ── VIDEO CONVERSION FUNCTIONS ─────────────────────────────────────────────
function updateVidBtn(){
  const fmt=getActivePill("#vidPills");
  const btn=document.getElementById("vidBtn");
  if(btn)btn.textContent=`Convert to ${fmt}`;
}

function convertVideo(){
  if(!uploadedFile){
    alert("Please upload a video file first.");
    return;
  }
  
  const format = getActivePill("#vidPills").toLowerCase();
  simulateVideoConversion(format);
}

function simulateVideoConversion(format){
  const btn=document.getElementById("vidBtn");
  const orig=btn.textContent;
  btn.disabled=true;btn.innerHTML=`<span class="spinner"></span> Converting…`;
  const rb=document.getElementById("resultBox");
  if(rb)rb.innerHTML=progressHTML("Analyzing video…");

  let pct=0;
  const iv=setInterval(()=>{
    pct+=Math.random()*12+5;
    const fill=document.getElementById("progressFill");
    const lbl=document.getElementById("progressLabel");
    if(fill)fill.style.width=Math.min(pct,95)+"%";
    if(lbl){
      if(pct<20)lbl.textContent="Analyzing video…";
      else if(pct<40)lbl.textContent="Decoding video…";
      else if(pct<60)lbl.textContent="Encoding to ${format.toUpperCase()}…";
      else if(pct<80)lbl.textContent="Optimizing…";
      else lbl.textContent="Finalizing…";
    }
  },350);

  setTimeout(()=>{
    clearInterval(iv);btn.disabled=false;btn.textContent=orig;
    const filename = uploadedFile.name.replace(/\.[^/.]+$/,"."+format);
    if(rb)rb.innerHTML=resultHTML(filename,format);
    
    // Add to history
    addToHistory('video', `Video conversion to ${format}`, filename, uploadedFile.size);
    
    // Show video info
    showVideoConversionInfo(uploadedFile, format);
  },4000);
}

function showVideoConversionInfo(file, format){
  const resultBox = document.getElementById("resultBox");
  if(!resultBox) return;
  
  const infoDiv = document.createElement('div');
  infoDiv.style.cssText = 'margin-top:1rem;padding:1rem;background:var(--surface2);border-radius:8px;font-size:12px;color:var(--muted)';
  infoDiv.innerHTML = `
    <div style="font-weight:600;margin-bottom:0.5rem">Conversion Details:</div>
    <div>Original: ${file.name} (${fmtSize(file.size)})</div>
    <div>Format: ${format.toUpperCase()}</div>
    <div>Estimated size: ~${Math.round(file.size * 0.8)}MB</div>
  `;
  
  resultBox.appendChild(infoDiv);
}

// ── AUDIO TO VIDEO CONVERSION ─────────────────────────────────────────────
function convertAudioToVideo(){
  if(!uploadedFile){
    alert("Please upload an audio file first.");
    return;
  }
  
  const background = getActivePill("#bgStylePills");
  simulateAudioToVideoConversion(background);
}

function simulateAudioToVideoConversion(background){
  const btn=document.getElementById("actionBtn");
  const orig=btn.textContent;
  btn.disabled=true;btn.innerHTML=`<span class="spinner"></span> Creating video…`;
  const rb=document.getElementById("resultBox");
  if(rb)rb.innerHTML=progressHTML("Processing audio…");

  let pct=0;
  const iv=setInterval(()=>{
    pct+=Math.random()*14+6;
    const fill=document.getElementById("progressFill");
    const lbl=document.getElementById("progressLabel");
    if(fill)fill.style.width=Math.min(pct,95)+"%";
    if(lbl){
      if(pct<25)lbl.textContent="Processing audio…";
      else if(pct<50)lbl.textContent="Creating ${background} background…";
      else if(pct<75)lbl.textContent="Synchronizing audio…";
      else lbl.textContent="Rendering video…";
    }
  },300);

  setTimeout(()=>{
    clearInterval(iv);btn.disabled=false;btn.textContent=orig;
    const filename = uploadedFile.name.replace(/\.[^/.]+$/,"-video.mp4");
    if(rb)rb.innerHTML=resultHTML(filename,"mp4");
    
    // Add to history
    addToHistory('video', `Audio to video (${background})`, filename, uploadedFile.size);
    
    // Show conversion details
    showAudioToVideoInfo(uploadedFile, background);
  },3800);
}

function showAudioToVideoInfo(file, background){
  const resultBox = document.getElementById("resultBox");
  if(!resultBox) return;
  
  const infoDiv = document.createElement('div');
  infoDiv.style.cssText = 'margin-top:1rem;padding:1rem;background:var(--surface2);border-radius:8px;font-size:12px;color:var(--muted)';
  infoDiv.innerHTML = `
    <div style="font-weight:600;margin-bottom:0.5rem">Video Creation Details:</div>
    <div>Audio: ${file.name} (${fmtSize(file.size)})</div>
    <div>Background: ${background}</div>
    <div>Duration: Audio length</div>
    <div>Resolution: 1920x1080</div>
  `;
  
  resultBox.appendChild(infoDiv);
}

// ── VIDEO TRANSCRIPTION ───────────────────────────────────────────────────
async function transcribeVideo(type){
  const btn=document.getElementById("transcribeBtn");
  const lang=document.getElementById("langSelect")?.value||"English";
  const fmt=getActivePill("#transFmt");
  const fn=uploadedFile?uploadedFile.name:`sample-${type}.${type==="video"?"mp4":"mp3"}`;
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
      <button class="action-btn success" style="margin-top:1rem" onclick="downloadTranscript('transcript.${fmt.includes('SRT')?'srt':'txt'}','txt')">⬇ Download .${fmt.includes('SRT')?'srt':'txt'}</button>
    </div>`;
  } catch(e){
    const errorMessage = handleApiError(e, "Video transcription");
    div.innerHTML=errBox(errorMessage);
    showNotification(errorMessage, "error");
  } finally {
    btn.disabled=false;btn.textContent="✦ AI Transcribe";
  }
}

function downloadTranscript(filename, ext){
  const content = getDemoTranscriptContent(ext);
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

function getDemoTranscriptContent(ext){
  if(ext === 'srt'){
    return `1
00:00:00,000 --> 00:00:05,000
Welcome to this demo transcript.

2
00:00:05,000 --> 00:00:10,000
This is a sample SRT subtitle file.

3
00:00:10,000 --> 00:00:15,000
Generated by ToolHub video transcription.`;
  } else {
    return `Video Transcript
================

This is a demo transcript generated by ToolHub's AI transcription service.

Speaker 1: Welcome to this demonstration of our video transcription capabilities.
Speaker 2: This service can accurately transcribe video content in multiple languages.
Speaker 1: It supports various output formats including plain text and SRT subtitles.

Generated: ${new Date().toLocaleString()}`;
  }
}

// ── ADVANCED VIDEO PROCESSING (Future Features) ───────────────────────────
function extractVideoMetadata(file){
  // Placeholder for video metadata extraction
  return {
    duration: '0:00',
    resolution: '1920x1080',
    codec: 'H.264',
    bitrate: '5000 kbps',
    frameRate: '30 fps'
  };
}

function generateVideoThumbnail(file){
  // Placeholder for video thumbnail generation
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==');
    }, 1000);
  });
}

// ── TOOL REGISTRATION ─────────────────────────────────────────────────────
console.log("Video tools loaded");
