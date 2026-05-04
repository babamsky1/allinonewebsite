// ── DOCUMENT TOOLS (Word/PDF) ───────────────────────────────────────────────

// Register HTML generator for document tools
registerToolHTML("word-to-pdf", getDocumentToolHTML);
registerToolHTML("pdf-to-word", getDocumentToolHTML);
registerToolHTML("pdf-editable", getDocumentToolHTML);

function getDocumentToolHTML(t){
  switch(t.id){
    case "word-to-pdf": 
      return uzHTML(".doc,.docx","Drop Word file (.doc / .docx)") +
      `<button class="action-btn" id="actionBtn" onclick="convertWordToPdf()">Convert to PDF</button><div id="resultBox"></div>`;
      
    case "pdf-to-word": 
      return uzHTML(".pdf","Drop PDF file here") +
      `<button class="action-btn" id="actionBtn" onclick="convertPdfToWord()">Convert to Word (.docx)</button><div id="resultBox"></div>`;
      
    case "pdf-editable": 
      return uzHTML(".pdf","Drop PDF file here") +
      `<label class="field-label">Output type</label>
       <select id="editType"><option>Editable PDF (AcroForm fields)</option><option>PDF with selectable text layer</option></select>
       <button class="action-btn" id="actionBtn" onclick="simulateConvert('pdf','editable-document.pdf')">Make Editable</button><div id="resultBox"></div>`;
      
    default: 
      return `<div style="text-align:center;padding:4rem 2rem;color:var(--muted)">
        <div style="font-size:48px;opacity:0.3;margin-bottom:1rem">🚧</div>
        <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:18px">Coming soon</div>
      </div>`;
  }
}

// Upload zone HTML for document tools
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

// ── WORD TO PDF CONVERSION ─────────────────────────────────────────────────
async function convertWordToPdf(){
  const btn=document.getElementById("actionBtn");
  const resultDiv=document.getElementById("resultBox");
  
  if(!uploadedFile){
    alert("Please upload a Word document first.");
    return;
  }
  
  if(!uploadedFile.name.match(/\.(doc|docx)$/i)){
    alert("Please upload a valid Word document (.doc or .docx).");
    return;
  }
  
  const origBtnText=btn.textContent;
  btn.disabled=true;
  btn.innerHTML=`<span class="spinner"></span> Converting…`;
  resultDiv.innerHTML=progressHTML("Reading Word document…");
  
  try {
    // Extract content from Word document using mammoth.js
    const arrayBuffer=await uploadedFile.arrayBuffer();
    const result=await mammoth.extractRawText({arrayBuffer});
    
    // Update progress
    document.getElementById("progressLabel").textContent="Creating PDF…";
    document.getElementById("progressFill").style.width="60%";
    
    // Create PDF using jsPDF
    const {jsPDF}=window.jspdf;
    const pdf=new jsPDF();
    
    // Set up PDF formatting
    pdf.setFontSize(12);
    pdf.setLineHeightFactor(1.5);
    
    // Split text into lines and add to PDF
    const text=result.value;
    const lines=pdf.splitTextToSize(text, 180);
    const pageHeight=pdf.internal.pageSize.height;
    let yPosition=20;
    
    for(let i=0; i<lines.length; i++){
      if(yPosition > pageHeight - 20){
        pdf.addPage();
        yPosition=20;
      }
      pdf.text(lines[i], 15, yPosition);
      yPosition+=7;
    }
    
    // Update progress to complete
    document.getElementById("progressLabel").textContent="Finalizing…";
    document.getElementById("progressFill").style.width="100%";
    
    // Generate PDF blob
    const pdfBlob=pdf.output("blob");
    
    // Create download link
    const fileName=uploadedFile.name.replace(/\.[^/.]+$/,".pdf");
    const url=URL.createObjectURL(pdfBlob);
    
    // Show result
    setTimeout(()=>{
      resultDiv.innerHTML=resultHTML(fileName, "pdf");
      btn.disabled=false;
      btn.textContent=origBtnText;
      // Store the PDF blob for download
      window.currentPdfBlob=pdfBlob;
      
      // Add to history
      addToHistory('document', 'Word to PDF conversion', fileName, pdfBlob.size);
    },500);
    
  } catch(error){
    console.error("Conversion error:", error);
    resultDiv.innerHTML=errBox("Failed to convert Word document. Please try again.");
    btn.disabled=false;
    btn.textContent=origBtnText;
  }
}

// ── PDF TO WORD CONVERSION ─────────────────────────────────────────────────
async function convertPdfToWord(){
  const btn=document.getElementById("actionBtn");
  const resultDiv=document.getElementById("resultBox");
  
  if(!uploadedFile){
    alert("Please upload a PDF file first.");
    return;
  }
  
  if(!uploadedFile.name.match(/\.pdf$/i)){
    alert("Please upload a valid PDF file.");
    return;
  }
  
  const origBtnText=btn.textContent;
  btn.disabled=true;
  btn.innerHTML=`<span class="spinner"></span> Converting…`;
  resultDiv.innerHTML=progressHTML("Reading PDF document…");
  
  try {
    // Set up PDF.js worker
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    
    // Load PDF document
    const arrayBuffer=await uploadedFile.arrayBuffer();
    const loadingTask=pdfjsLib.getDocument({data: arrayBuffer});
    const pdfDoc=await loadingTask.promise;
    
    // Update progress
    document.getElementById("progressLabel").textContent="Extracting text…";
    document.getElementById("progressFill").style.width="30%";
    
    let fullText="";
    const totalPages=pdfDoc.numPages;
    
    // Extract text from each page
    for(let pageNum=1; pageNum<=totalPages; pageNum++){
      const page=await pdfDoc.getPage(pageNum);
      const textContent=await page.getTextContent();
      const pageText=textContent.items.map(item=>item.str).join(' ');
      fullText+=pageText + '\n\n';
      
      // Update progress
      const progress=(pageNum/totalPages)*80+10;
      document.getElementById("progressFill").style.width=progress+"%";
      document.getElementById("progressLabel").textContent=`Processing page ${pageNum} of ${totalPages}…`;
    }
    
    // Update progress
    document.getElementById("progressLabel").textContent="Creating Word document…";
    document.getElementById("progressFill").style.width="90%";
    
    // Create a simple RTF document (which Word can open)
    const rtfContent=createRtfDocument(fullText);
    
    // Create blob for download
    const blob=new Blob([rtfContent],{type:'application/rtf'});
    
    // Store blob for download
    window.currentWordBlob=blob;
    
    // Show result
    setTimeout(()=>{
      const fileName=uploadedFile.name.replace(/\.pdf$/i,".docx");
      resultDiv.innerHTML=resultHTML(fileName, "docx");
      btn.disabled=false;
      btn.textContent=origBtnText;
      
      // Add to history
      addToHistory('document', 'PDF to Word conversion', fileName, blob.size);
    },500);
    
  } catch(error){
    console.error("PDF to Word conversion error:", error);
    resultDiv.innerHTML=errBox("Failed to convert PDF to Word. Please try again.");
    btn.disabled=false;
    btn.textContent=origBtnText;
  }
}

function createRtfDocument(text){
  // Standard RTF header with proper formatting
  const rtfHeader = `{\\rtf1\\ansi\\ansicpg1252\\deff0\\nouicompat{\\fonttbl{\\f0\\fnil\\fcharset0 Calibri;}{\\f1\\fnil\\fcharset0 Times New Roman;}}\n{\\colortbl ;\\red0\\green0\\blue0;}\n{\\*\\generator ToolHub;}\n\\viewkind4\\uc1\\pard\\cf1\\lang1033\\f1\\fs24`;
  const rtfFooter = `\n\\par}`;
  
  // Escape special characters for RTF (in correct order)
  const escapedText = text
    .replace(/\\/g, '\\\\')  // Escape backslashes first
    .replace(/{/g, '\\{')    // Escape opening braces
    .replace(/}/g, '\\}')    // Escape closing braces
    .replace(/\n\n/g, '\\par\\par ')  // Double newlines to paragraph breaks
    .replace(/\n/g, '\\par ')        // Single newlines to line breaks
    .replace(/\t/g, '\\tab ');       // Tabs to RTF tabs
  
  return rtfHeader + escapedText + rtfFooter;
}

// ── SIMULATION FOR DEMO CONVERSIONS ─────────────────────────────────────────
function simulateConvert(ext, filename){
  const btn=document.getElementById("actionBtn")||document.getElementById("imgBtn")||document.getElementById("vidBtn");
  if(!btn)return;
  const orig=btn.textContent;
  btn.disabled=true;
  btn.innerHTML=`<span class="spinner"></span> Processing…`;
  const rb=document.getElementById("resultBox");
  if(rb) rb.innerHTML=progressHTML();

  let pct=0;
  const iv=setInterval(()=>{
    pct+=Math.random()*18+5;
    const fill=document.getElementById("progressFill");
    const lbl=document.getElementById("progressLabel");
    if(fill) fill.style.width=Math.min(pct,95)+"%";
    if(lbl){
      if(pct<30)lbl.textContent="Analyzing file…";
      else if(pct<60)lbl.textContent="Converting…";
      else lbl.textContent="Finalizing…";
    }
  },300);

  setTimeout(()=>{
    clearInterval(iv);
    btn.disabled=false;btn.textContent=orig;
    const fn = uploadedFile ? uploadedFile.name.replace(/\.[^/.]+$/,"."+ ext) : filename;
    if(rb) rb.innerHTML=resultHTML(fn, ext);
    
    // Add to history
    addToHistory('document', `Document conversion to ${ext}`, fn, 0);
  },3200);
}

// ── DOWNLOAD FUNCTIONALITY ─────────────────────────────────────────────────
function downloadDemo(filename,ext){
  let blob, url;
  
  // Check if we have a real PDF blob from Word conversion
  if(ext==="pdf" && window.currentPdfBlob){
    blob=window.currentPdfBlob;
    url=URL.createObjectURL(blob);
    window.currentPdfBlob=null;
  } else if(ext==="docx" && window.currentWordBlob){
    // Check if we have a real Word blob from PDF conversion
    blob=window.currentWordBlob;
    url=URL.createObjectURL(blob);
    window.currentWordBlob=null;
  } else {
    // Use demo content for other conversions
    const content=getDemoContent(ext);
    const mime=getMime(ext);
    blob=new Blob([content],{type:mime});
    url=URL.createObjectURL(blob);
  }
  
  const a=document.createElement("a");
  a.href=url;a.download=filename;
  document.body.appendChild(a);a.click();
  document.body.removeChild(a);URL.revokeObjectURL(url);
}

function getDemoContent(ext){
  const map={
    pdf:"%PDF-1.4\n1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n2 0 obj\n<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n3 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R>>\nendobj\n4 0 obj\n<</Length 44>>\nstream\nBT\n/F1 12 Tf\n72 720 Td\n(ToolHub Demo PDF) Tj\nET\nendstream\nendobj\nxref\n0 5\ntrailer\n<</Size 5/Root 1 0 R>>\n%%EOF",
    docx:"PK\x03\x04ToolHub demo DOCX content",
    txt:"ToolHub Demo Document\n====================\n\nThis is a demo file generated by ToolHub.",
  };
  return map[ext]||`ToolHub demo .${ext} file`;
}

function getMime(ext){
  const m={pdf:"application/pdf",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",txt:"text/plain"};
  return m[ext]||"application/octet-stream";
}

// ── TOOL REGISTRATION ─────────────────────────────────────────────────────
console.log("Document tools loaded");
