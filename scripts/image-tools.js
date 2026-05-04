// ── IMAGE TOOLS (Background Removal & Conversion) ────────────────────────

// Register HTML generator for image tools
registerToolHTML("remove-bg", getImageToolHTML);
registerToolHTML("img-convert", getImageToolHTML);

function getImageToolHTML(t){
  switch(t.id){
    case "remove-bg": 
      return uzHTML("image/*","Drop an image (JPG, PNG, WEBP…)") +
      `<label class="field-label">Detection mode</label>
       <div class="pills" id="bgPills">
         ${["Auto-detect","People & Portraits","Products","Animals","Cars","Artwork"].map((m,i)=>`<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#bgPills')">${m}</button>`).join("")}
       </div>
       <button class="action-btn" id="actionBtn" onclick="simulateImageConvert('png','no-background.png')">Remove Background</button><div id="resultBox"></div>`;
       
    case "img-convert": 
      return uzHTML("image/*","Drop any image file") +
      `<label class="field-label">Convert to</label>
       <div class="pills" id="imgPills">
         ${["PNG","JPG","WEBP","GIF","BMP","TIFF","AVIF","ICO"].map((f,i)=>`<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#imgPills');updateImgBtn()">${f}</button>`).join("")}
       </div>
       <button class="action-btn" id="imgBtn" onclick="simulateImageConvert(getActivePill('#imgPills').toLowerCase(),'converted.'+getActivePill('#imgPills').toLowerCase())">Convert to PNG</button><div id="resultBox"></div>`;
       
    default: 
      return `<div style="text-align:center;padding:4rem 2rem;color:var(--muted)">
        <div style="font-size:48px;opacity:0.3;margin-bottom:1rem">🚧</div>
        <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:18px">Coming soon</div>
      </div>`;
  }
}

// Upload zone HTML for image tools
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

// ── IMAGE CONVERSION FUNCTIONS ─────────────────────────────────────────────
function updateImgBtn(){
  const fmt=getActivePill("#imgPills");
  const btn=document.getElementById("imgBtn");
  if(btn)btn.textContent=`Convert to ${fmt}`;
  btn.setAttribute("onclick",`simulateImageConvert('${fmt.toLowerCase()}','converted.${fmt.toLowerCase()}')`);
}

function simulateImageConvert(ext, filename){
  const btn=document.getElementById("actionBtn")||document.getElementById("imgBtn");
  if(!btn)return;
  const orig=btn.textContent;
  btn.disabled=true;
  btn.innerHTML=`<span class="spinner"></span> Processing…`;
  const rb=document.getElementById("resultBox");
  if(rb) rb.innerHTML=progressHTML("Analyzing image…");

  let pct=0;
  const iv=setInterval(()=>{
    pct+=Math.random()*15+8;
    const fill=document.getElementById("progressFill");
    const lbl=document.getElementById("progressLabel");
    if(fill) fill.style.width=Math.min(pct,95)+"%";
    if(lbl){
      if(pct<25)lbl.textContent="Analyzing image…";
      else if(pct<50)lbl.textContent="Processing pixels…";
      else if(pct<75)lbl.textContent="Applying filters…";
      else lbl.textContent="Finalizing…";
    }
  },250);

  setTimeout(()=>{
    clearInterval(iv);
    btn.disabled=false;btn.textContent=orig;
    const fn = uploadedFile ? uploadedFile.name.replace(/\.[^/.]+$/,"."+ ext) : filename;
    if(rb) rb.innerHTML=resultHTML(fn, ext);
    
    // Add to history
    addToHistory('image', `Image conversion to ${ext}`, fn, 0);
    
    // Show preview for image conversions
    if(uploadedFile && (ext === 'png' || ext === 'jpg' || ext === 'webp')){
      showImagePreview(uploadedFile, ext);
    }
  },2800);
}

// ── BACKGROUND REMOVAL SIMULATION ─────────────────────────────────────────
function simulateBackgroundRemoval(){
  const btn=document.getElementById("actionBtn");
  if(!btn)return;
  const orig=btn.textContent;
  const mode=getActivePill("#bgPills");
  
  btn.disabled=true;
  btn.innerHTML=`<span class="spinner"></span> Removing background…`;
  const rb=document.getElementById("resultBox");
  if(rb) rb.innerHTML=progressHTML("Detecting subject…");

  let pct=0;
  const iv=setInterval(()=>{
    pct+=Math.random()*12+6;
    const fill=document.getElementById("progressFill");
    const lbl=document.getElementById("progressLabel");
    if(fill) fill.style.width=Math.min(pct,95)+"%";
    if(lbl){
      if(pct<20)lbl.textContent="Detecting subject…";
      else if(pct<40)lbl.textContent="Analyzing edges…";
      else if(pct<60)lbl.textContent="Removing background…";
      else if(pct<80)lbl.textContent="Refining edges…";
      else lbl.textContent="Finalizing…";
    }
  },300);

  setTimeout(()=>{
    clearInterval(iv);
    btn.disabled=false;btn.textContent=orig;
    const fn = uploadedFile ? uploadedFile.name.replace(/\.[^/.]+$/,"-no-bg.png") : "no-background.png";
    if(rb) rb.innerHTML=resultHTML(fn, "png");
    
    // Add to history
    addToHistory('image', `Background removal (${mode})`, fn, 0);
    
    // Show preview
    if(uploadedFile){
      showBackgroundRemovalPreview(uploadedFile, mode);
    }
  },3500);
}

// ── IMAGE PREVIEW FUNCTIONS ───────────────────────────────────────────────
function showImagePreview(file, targetFormat){
  const reader = new FileReader();
  reader.onload = function(e) {
    const resultBox = document.getElementById("resultBox");
    if(!resultBox) return;
    
    const img = document.createElement('img');
    img.src = e.target.result;
    img.style.maxWidth = '100%';
    img.style.maxHeight = '200px';
    img.style.borderRadius = '8px';
    img.style.marginTop = '1rem';
    
    // Add preview to result box
    const existingContent = resultBox.innerHTML;
    resultBox.innerHTML = existingContent.replace('</div>', `<div style="margin-top:1rem;text-align:center">
      <div style="font-size:12px;color:var(--muted);margin-bottom:0.5rem">Preview:</div>
    </div><div style="text-align:center"></div></div>`);
    
    const previewContainer = resultBox.querySelector('div[style*="text-align:center"]:last-child');
    if(previewContainer){
      previewContainer.appendChild(img);
    }
  };
  reader.readAsDataURL(file);
}

function showBackgroundRemovalPreview(file, mode){
  const reader = new FileReader();
  reader.onload = function(e) {
    const resultBox = document.getElementById("resultBox");
    if(!resultBox) return;
    
    // Create before/after comparison
    const comparison = document.createElement('div');
    comparison.style.cssText = 'display:flex;gap:1rem;margin-top:1rem;align-items:center';
    comparison.innerHTML = `
      <div style="flex:1;text-align:center">
        <div style="font-size:12px;color:var(--muted);margin-bottom:0.5rem">Original:</div>
        <img src="${e.target.result}" style="max-width:100%;max-height:150px;border-radius:8px">
      </div>
      <div style="font-size:24px;color:var(--muted)">→</div>
      <div style="flex:1;text-align:center">
        <div style="font-size:12px;color:var(--muted);margin-bottom:0.5rem">Background Removed (${mode}):</div>
        <div style="width:100%;height:150px;background:linear-gradient(45deg,#ddd 25%,transparent 25%,transparent 75%,#ddd 75%,#ddd),linear-gradient(45deg,#ddd 25%,transparent 25%,transparent 75%,#ddd 75%,#ddd);background-size:20px 20px;background-position:0 0,10px 10px;border-radius:8px;display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:12px">
          Preview unavailable
        </div>
      </div>
    `;
    
    // Add comparison to result box
    const existingContent = resultBox.innerHTML;
    resultBox.innerHTML = existingContent.replace('</div>', '</div>') + comparison.outerHTML;
  };
  reader.readAsDataURL(file);
}

// ── ADVANCED IMAGE PROCESSING (Future Features) ───────────────────────────
function processImageWithFilters(filters){
  // Placeholder for advanced image processing
  console.log('Processing image with filters:', filters);
  
  // This would integrate with image processing libraries
  // such as Canvas API, WebGL, or external APIs
  
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        processed: true,
        filters: filters,
        outputFormat: 'png'
      });
    }, 2000);
  });
}

function applyImageAdjustments(adjustments){
  // Placeholder for image adjustments (brightness, contrast, saturation, etc.)
  console.log('Applying adjustments:', adjustments);
  
  return {
    brightness: adjustments.brightness || 0,
    contrast: adjustments.contrast || 0,
    saturation: adjustments.saturation || 0,
    hue: adjustments.hue || 0
  };
}

// ── DOWNLOAD FUNCTIONALITY ─────────────────────────────────────────────────
function downloadImage(filename, format, imageData = null){
  let blob, url;
  
  if(imageData){
    // Use provided image data
    blob = new Blob([imageData], {type: `image/${format}`});
  } else if(uploadedFile){
    // Use uploaded file (demo purposes)
    blob = new Blob([uploadedFile], {type: uploadedFile.type});
  } else {
    // Generate demo content
    const content = generateDemoImageContent(format);
    const mime = getImageMime(format);
    blob = new Blob([content], {type: mime});
  }
  
  url = URL.createObjectURL(blob);
  
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function generateDemoImageContent(format){
  // Generate minimal valid image content for demo purposes
  switch(format){
    case 'png':
      return new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]); // PNG header
    case 'jpg':
    case 'jpeg':
      return new Uint8Array([0xFF, 0xD8, 0xFF]); // JPEG header
    case 'webp':
      return new Uint8Array([0x52, 0x49, 0x46, 0x46]); // RIFF header
    default:
      return new Uint8Array([0x00]); // Minimal content
  }
}

function getImageMime(format){
  const mimes = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    bmp: 'image/bmp',
    tiff: 'image/tiff',
    avif: 'image/avif',
    ico: 'image/x-icon'
  };
  return mimes[format] || 'image/png';
}

// ── TOOL REGISTRATION ─────────────────────────────────────────────────────
console.log("Image tools loaded");
