// ── TEXT TOOLS (Grammar Checker & Paraphraser) ───────────────────────────

// Register HTML generator for text tools
registerToolHTML("grammar", getTextToolHTML);
registerToolHTML("paraphrase", getTextToolHTML);

function getTextToolHTML(t){
  switch(t.id){
    case "grammar": 
      return `
        <textarea id="grammarText" rows="7" placeholder="Paste your text here to check grammar, spelling, and punctuation…"></textarea>
        <div class="textarea-footer">
          <span id="gramCount" style="color:var(--subtle)">0 characters</span>
          <button class="clear-btn" onclick="clearTA('grammarText','gramCount')">Clear</button>
        </div>
        <button class="action-btn" id="grammarBtn" onclick="checkGrammar()">✦ Check Grammar</button>
        <div id="grammarResult"></div>`;
        
    case "paraphrase": 
      return `
        <textarea id="paraText" rows="6" placeholder="Enter text to paraphrase…"></textarea>
        <div class="textarea-footer">
          <span id="paraCount" style="color:var(--subtle)">0 characters</span>
          <button class="clear-btn" onclick="clearTA('paraText','paraCount')">Clear</button>
        </div>
        <label class="field-label" style="margin-top:0.25rem">Paraphrase style</label>
        <div class="pills" id="stylePills">
          ${["Standard","Formal","Casual","Creative","Concise","Academic","Simple"].map((s,i)=>`<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#stylePills')">${s}</button>`).join("")}
        </div>
        <button class="action-btn" id="paraBtn" onclick="paraphrase()">✦ Paraphrase</button>
        <div id="paraResult"></div>`;
        
    default: 
      return `<div style="text-align:center;padding:4rem 2rem;color:var(--muted)">
        <div style="font-size:48px;opacity:0.3;margin-bottom:1rem">🚧</div>
        <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:18px">Coming soon</div>
      </div>`;
  }
}

// ── TEXT INPUT HANDLING ───────────────────────────────────────────────────
function updateCharCount(taId, spanId){
  const ta=document.getElementById(taId);
  const sp=document.getElementById(spanId);
  if(ta&&sp) sp.textContent=ta.value.length+" characters";
}

function clearTA(taId, spanId){
  const ta=document.getElementById(taId);if(ta)ta.value="";
  const sp=document.getElementById(spanId);if(sp)sp.textContent="0 characters";
  const r=document.getElementById(taId==="grammarText"?"grammarResult":"paraResult");
  if(r)r.innerHTML="";
}

// ── GRAMMAR CHECKER ───────────────────────────────────────────────────────
async function checkGrammar(){
  const text=document.getElementById("grammarText").value.trim();
  
  // Validate input
  const validation = validateTextInput(text, 10, 10000);
  if(!validation.valid){
    showNotification(validation.errors.join(", "), "error");
    return;
  }
  
  const btn=document.getElementById("grammarBtn");
  const div=document.getElementById("grammarResult");
  btn.disabled=true;btn.innerHTML=`<span class="spinner"></span> Checking…`;
  div.innerHTML=`<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 AI is analyzing your text…</div>`;

  if(!checkApiKey()) return;

  try {
    const operation = async () => {
      const resp=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{"Content-Type":"application/json","anthropic-version":"2023-06-01","x-api-key":apiKey},
        body:JSON.stringify({
          model:MODEL,max_tokens:1500,
          messages:[{role:"user",content:`You are an expert grammar checker. Analyze the following text for grammar, spelling, punctuation, and style errors.

Return ONLY a valid JSON object with NO markdown, NO code fences, NO extra text:
{
  "corrected": "the fully corrected version of the text",
  "score": 85,
  "errors": [
    {"original": "wrong word/phrase", "fixed": "corrected version", "type": "grammar|spelling|punctuation|style|word-choice"}
  ]
}

Text to analyze: """${text.replace(/"/g,'\\"')}"""`}]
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
    let raw=data.content.find(c=>c.type==="text")?.text||"{}";
    raw=raw.replace(/```json|```/g,"").trim();
    const result=JSON.parse(raw);
    
    addToHistory('grammar', 'Grammar check', `Text (${text.length} chars)`, text.length);
    
    renderGrammar(result);
  } catch(e){
    const errorMessage = handleApiError(e, "Grammar check");
    div.innerHTML=errBox(errorMessage);
    showNotification(errorMessage, "error");
  } finally {
    btn.disabled=false;btn.textContent="✦ Check Grammar";
  }
}

function renderGrammar(r){
  const div=document.getElementById("grammarResult");
  const score=r.score||100;
  const cls=score>=85?"score-good":score>=65?"score-mid":"score-bad";
  const errs=(r.errors||[]);
  const errHTML=errs.map(e=>`<div class="error-item">
    <span class="err-orig">${escHtml(e.original)}</span>
    <span class="err-arrow">→</span>
    <span class="err-fix">${escHtml(e.fixed)}</span>
    <span class="err-type">${escHtml(e.type)}</span>
  </div>`).join("");

  div.innerHTML=`<div style="margin-top:1rem">
    <div class="score-wrap">
      <div class="score-circle ${cls}">${score}</div>
      <div class="err-count">${errs.length===0?"No issues found! 🎉":`${errs.length} issue${errs.length!==1?"s":""} found`}</div>
    </div>
    ${errs.length?`<div style="margin-bottom:0.75rem">${errHTML}</div>`:""}
    <div class="corrected-box">
      <div class="corrected-label">✓ Corrected text</div>
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem">
        <div class="ai-text">${escHtml(r.corrected||"")}</div>
        <button class="copy-btn" style="flex-shrink:0" onclick="copyText(this,'${escHtml(r.corrected||"").replace(/'/g,"\\'")}')">Copy</button>
      </div>
    </div>
  </div>`;
}

// ── PARAPHRASER ───────────────────────────────────────────────────────────
async function paraphrase(){
  const text=document.getElementById("paraText").value.trim();
  
  // Validate input
  const validation = validateTextInput(text, 10, 8000);
  if(!validation.valid){
    showNotification(validation.errors.join(", "), "error");
    return;
  }
  
  const style=getActivePill("#stylePills")||"Standard";
  const btn=document.getElementById("paraBtn");
  const div=document.getElementById("paraResult");
  btn.disabled=true;btn.innerHTML=`<span class="spinner"></span> Rewriting…`;
  div.innerHTML=`<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 AI is rewriting in ${style} style…</div>`;

  if(!checkApiKey()) return;

  const styleGuides={
    Standard:"natural, clear, and well-structured",
    Formal:"professional, sophisticated, and formal — suitable for business or academic contexts",
    Casual:"friendly, conversational, and easy to read — like talking to a friend",
    Creative:"imaginative and vivid, using metaphors and engaging language",
    Concise:"as brief as possible while preserving the core meaning — remove all redundancy",
    Academic:"scholarly, precise, and with academic vocabulary",
    Simple:"very easy to understand, short sentences, basic vocabulary — suitable for any audience"
  };

  try {
    const operation = async () => {
      const resp=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{"Content-Type":"application/json","anthropic-version":"2023-06-01","x-api-key":apiKey},
        body:JSON.stringify({
          model:MODEL,max_tokens:1500,
          messages:[{role:"user",content:`Paraphrase the following text in a ${style} style. 
Style definition: ${styleGuides[style]||"natural and clear"}.
Do NOT change the meaning. Return ONLY the paraphrased text — no quotes, no explanations, no preamble.

Original text:
${text}`}]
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
    const result=data.content.find(c=>c.type==="text")?.text||"";
    
    addToHistory('paraphrase', `Paraphrase (${style})`, `Text (${text.length} chars)`, result.length);
    
    div.innerHTML=`<div class="ai-box" style="margin-top:0.5rem">
      <div class="ai-box-header">
        <div class="ai-box-title">Paraphrased · ${style}</div>
        <button class="copy-btn" onclick="copyText(this,'${escHtml(result).replace(/'/g,"\\'")}')">Copy</button>
      </div>
      <div class="ai-text">${escHtml(result)}</div>
      <div style="margin-top:1rem;display:flex;gap:0.5rem;flex-wrap:wrap">
        <button class="secondary-btn" onclick="compareTexts('${escHtml(text).replace(/'/g,"\\'")}', '${escHtml(result).replace(/'/g,"\\'")}')">Compare</button>
        <button class="secondary-btn" onclick="downloadParaphrase('${escHtml(result).replace(/'/g,"\\'")}', '${style}')">Download</button>
      </div>
    </div>`;
    
    // Show paraphrase analysis
    showParaphraseAnalysis(text, result, style);
  } catch(e){
    const errorMessage = handleApiError(e, "Paraphrase");
    div.innerHTML=errBox(errorMessage);
    showNotification(errorMessage, "error");
  } finally {
    btn.disabled=false;btn.textContent="✦ Paraphrase";
  }
}

function showParaphraseAnalysis(original, paraphrased, style){
  const resultDiv = document.getElementById("paraResult");
  if(!resultDiv) return;
  
  const analysisDiv = document.createElement('div');
  analysisDiv.style.cssText = 'margin-top:1rem;padding:1rem;background:var(--surface2);border-radius:8px;font-size:12px;color:var(--muted)';
  
  const originalWords = original.split(' ').length;
  const paraphrasedWords = paraphrased.split(' ').length;
  const wordChange = paraphrasedWords - originalWords;
  const similarity = calculateTextSimilarity(original, paraphrased);
  
  analysisDiv.innerHTML = `
    <div style="font-weight:600;margin-bottom:0.5rem">Paraphrase Analysis:</div>
    <div>Style: ${style}</div>
    <div>Original words: ${originalWords}</div>
    <div>Paraphrased words: ${paraphrasedWords}</div>
    <div>Word change: ${wordChange > 0 ? '+' : ''}${wordChange}</div>
    <div>Similarity: ${similarity}%</div>
  `;
  
  resultDiv.appendChild(analysisDiv);
}

function calculateTextSimilarity(text1, text2){
  // Simple similarity calculation based on word overlap
  const words1 = new Set(text1.toLowerCase().split(/\s+/));
  const words2 = new Set(text2.toLowerCase().split(/\s+/));
  
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  
  return Math.round((intersection.size / union.size) * 100);
}

function compareTexts(original, paraphrased){
  const modal = document.createElement('div');
  modal.className = 'api-key-modal';
  modal.innerHTML = `
    <div class="modal-backdrop" onclick="closeComparisonModal()"></div>
    <div class="modal-content" style="max-width:600px">
      <h3>📝 Text Comparison</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin:1rem 0">
        <div>
          <h4 style="margin-bottom:0.5rem;color:var(--muted)">Original</h4>
          <div style="background:var(--surface);padding:1rem;border-radius:8px;font-size:14px;line-height:1.5;max-height:300px;overflow-y:auto">${original}</div>
        </div>
        <div>
          <h4 style="margin-bottom:0.5rem;color:var(--muted)">Paraphrased</h4>
          <div style="background:var(--surface);padding:1rem;border-radius:8px;font-size:14px;line-height:1.5;max-height:300px;overflow-y:auto">${paraphrased}</div>
        </div>
      </div>
      <div class="modal-buttons">
        <button class="primary-btn" onclick="closeComparisonModal()">Close</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function closeComparisonModal(){
  const modal = document.querySelector('.api-key-modal');
  if(modal) modal.remove();
}

function downloadParaphrase(text, style){
  const content = `Paraphrased Text - ${style} Style
=====================================

${text}

---
Generated by ToolHub Paraphraser
Date: ${new Date().toLocaleString()}
Style: ${style}
`;
  
  const blob = new Blob([content], {type: 'text/plain'});
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement("a");
  a.href = url;
  a.download = `paraphrased-${style.toLowerCase()}-${Date.now()}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── ADVANCED TEXT ANALYSIS (Future Features) ───────────────────────────────
function analyzeReadability(text){
  // Placeholder for readability analysis
  const sentences = text.split(/[.!?]+/).filter(s => s.trim());
  const words = text.split(/\s+/);
  const avgWordsPerSentence = words.length / sentences.length;
  const avgCharsPerWord = text.replace(/\s/g, '').length / words.length;
  
  return {
    fleschScore: Math.round(206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgCharsPerWord)),
    avgWordsPerSentence: Math.round(avgWordsPerSentence),
    avgCharsPerWord: Math.round(avgCharsPerWord),
    readingLevel: avgWordsPerSentence > 20 ? 'Advanced' : avgWordsPerSentence > 15 ? 'Intermediate' : 'Basic'
  };
}

function extractKeywords(text, maxKeywords = 10){
  // Placeholder for keyword extraction
  const words = text.toLowerCase().split(/\W+/).filter(w => w.length > 3);
  const wordFreq = {};
  
  words.forEach(word => {
    wordFreq[word] = (wordFreq[word] || 0) + 1;
  });
  
  return Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxKeywords)
    .map(([word, freq]) => ({ word, frequency: freq }));
}

function detectLanguage(text){
  // Placeholder for language detection
  const commonWords = {
    english: ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'],
    spanish: ['el', 'la', 'y', 'o', 'pero', 'en', 'de', 'para', 'con', 'por'],
    french: ['le', 'la', 'et', 'ou', 'mais', 'dans', 'de', 'pour', 'avec', 'par'],
    german: ['der', 'die', 'und', 'oder', 'aber', 'in', 'zu', 'für', 'mit', 'von']
  };
  
  const words = text.toLowerCase().split(/\W+/);
  let bestMatch = { language: 'unknown', score: 0 };
  
  for(const [lang, common] of Object.entries(commonWords)){
    const score = common.filter(word => words.includes(word)).length;
    if(score > bestMatch.score){
      bestMatch = { language: lang, score };
    }
  }
  
  return bestMatch.language;
}

// ── TEXT FORMATTING UTILITIES ─────────────────────────────────────────────
function formatText(text, format){
  switch(format){
    case 'uppercase':
      return text.toUpperCase();
    case 'lowercase':
      return text.toLowerCase();
    case 'titlecase':
      return text.replace(/\w\S*/g, txt => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
    case 'sentencecase':
      return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
    default:
      return text;
  }
}

function removeExtraWhitespace(text){
  return text.replace(/\s+/g, ' ').trim();
}

function addLineBreaks(text, interval = 3){
  const sentences = text.split(/[.!?]+/);
  const result = [];
  
  for(let i = 0; i < sentences.length; i += interval){
    result.push(sentences.slice(i, i + interval).join('. '));
  }
  
  return result.join('.\n\n');
}

// ── TOOL REGISTRATION ─────────────────────────────────────────────────────
console.log("Text tools loaded");

// Register JS attacher for text tools
registerToolJSAttacher("grammar", function(toolId){
  const ta=document.getElementById("grammarText");
  if(ta) ta.addEventListener("input",()=>updateCharCount("grammarText","gramCount"));
});

registerToolJSAttacher("paraphrase", function(toolId){
  const ta=document.getElementById("paraText");
  if(ta) ta.addEventListener("input",()=>updateCharCount("paraText","paraCount"));
});
