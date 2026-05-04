// ── MATHLAB (Advanced Math Solver with Graph Plotting) ─────────────────────

// Register HTML generator for MathLab
registerToolHTML("mathlab", getMathLabHTML);

function getMathLabHTML(t){
  return `
    <div class="math-input-row">
      <input type="text" id="mathExpr" placeholder="e.g.  x² + 5x + 6 = 0  or  ∫ sin(x) dx" onkeydown="if(event.key==='Enter')solveMath()">
      <button class="action-btn" id="mathBtn" onclick="solveMath()">Solve</button>
    </div>
    <div class="math-options">
      <label class="field-label">Plot graph</label>
      <div class="pills" id="graphPills">
        ${["No plot","Function plot","2D plot","Polar plot"].map((p,i)=>`<button class="pill${i===0?" active":""}" onclick="selectPill(this,'#graphPills')">${p}</button>`).join("")}
      </div>
    </div>
    <div class="presets-label">Quick examples</div>
    <div class="preset-list">
      ${["x^2 + 5x + 6 = 0","∫ sin(x) dx","d/dx (x^3 + 2x)","2x + 3y = 12, x - y = 1","lim x→0 sin(x)/x","det([[1,2],[3,4]])","sin(30°)","log2(128)","√(144)","3! + 2^5"].map(p=>`<span class="preset" onclick="usePreset('${p.replace(/'/g,"\\'")}')">${p}</span>`).join("")}
    </div>
    <div id="mathResult"></div>
    <div id="graphContainer" style="display:none" class="graph-container">
      <canvas id="mathGraph" width="400" height="300"></canvas>
      <div class="graph-controls">
        <button class="graph-btn" onclick="zoomGraph('in')">🔍+</button>
        <button class="graph-btn" onclick="zoomGraph('out')">🔍-</button>
        <button class="graph-btn" onclick="resetGraph()">↻</button>
      </div>
    </div>
    <div id="histSection" style="display:none" class="history-section">
      <div class="hist-label">History</div>
      <div id="histItems"></div>
    </div>`;
}

// ── MATH SOLVER ───────────────────────────────────────────────────────────
async function solveMath(){
  const expr=document.getElementById("mathExpr").value.trim();
  if(!expr)return;
  const btn=document.getElementById("mathBtn");
  const div=document.getElementById("mathResult");
  btn.disabled=true;btn.innerHTML=`<span class="spinner"></span>`;
  div.innerHTML=`<div style="text-align:center;padding:2rem;color:var(--muted);font-size:13px">🤖 Solving…</div>`;

  if(!checkApiKey()) return;

  try {
    const operation = async () => {
      const resp=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{"Content-Type":"application/json","anthropic-version":"2023-06-01","x-api-key":apiKey},
        body:JSON.stringify({
          model:MODEL,max_tokens:1500,
          messages:[{role:"user",content:`You are an expert math solver like Wolfram Alpha or MATLAB.
Solve this math problem: "${expr.replace(/"/g,'\\"')}"

Return ONLY valid JSON with NO markdown fences, NO extra text:
{
  "result": "the exact final answer as a clean string",
  "type": "equation|integral|derivative|limit|matrix|arithmetic|trigonometry|logarithm|combinatorics|other",
  "steps": ["Step 1: description", "Step 2: description", "Step 3: description"],
  "notes": "optional brief note about the answer, or empty string"
}`}]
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
    
    mathHistory.unshift({q:expr,a:result.result||""});
    if(mathHistory.length>10)mathHistory.pop();
    renderHistory();
    
    addToHistory('math', `Math problem: ${result.type}`, expr, expr.length);
    
    renderMath(result,expr);
  } catch(e){
    const errorMessage = handleApiError(e, "Math solving");
    div.innerHTML=errBox("Failed to solve. Check your expression or connection.<br><code style='font-size:11px'>"+escHtml(e.message)+"</code>");
    showNotification(errorMessage, "error");
  } finally {
    btn.disabled=false;btn.textContent="Solve";
  }
}

function renderMath(r,expr){
  const div=document.getElementById("mathResult");
  const steps=(r.steps||[]).map((s,i)=>`<div class="math-step"><div class="step-num">${i+1}</div><div class="step-text">${escHtml(s)}</div></div>`).join("");
  
  // Check if we should plot a graph
  const plotType = getActivePill("#graphPills");
  if(plotType !== "No plot" && (r.type === "equation" || r.type === "integral" || r.type === "derivative")){
    plotMathFunction(expr, plotType);
  } else {
    // Hide graph container
    const graphContainer = document.getElementById("graphContainer");
    if(graphContainer) graphContainer.style.display = "none";
  }
  
  div.innerHTML=`<div class="math-result">
    <div class="math-type-badge">${escHtml(r.type||"calculation")}</div>
    <div class="math-answer">${escHtml(r.result||"No solution")}</div>
    ${steps?`<div class="math-steps-title">Step-by-step</div>${steps}`:""}
    ${r.notes?`<div style="font-size:12px;color:var(--muted);margin-top:0.75rem;padding-top:0.75rem;border-top:1px solid var(--border)">${escHtml(r.notes)}</div>`:""}
    <button class="copy-btn" style="margin-top:1rem" onclick="copyText(this,'${escHtml(r.result||"").replace(/'/g,"\\'")}')">Copy answer</button>
  </div>`;
}

// ── GRAPH PLOTTING ─────────────────────────────────────────────────────────
function plotMathFunction(expr, plotType){
  const canvas = document.getElementById("mathGraph");
  const container = document.getElementById("graphContainer");
  
  if(!canvas || !container) return;
  
  container.style.display = "block";
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  
  // Clear canvas
  ctx.clearRect(0, 0, width, height);
  
  // Set up coordinate system
  ctx.save();
  ctx.translate(width/2, height/2);
  ctx.scale(1, -1); // Flip Y axis for mathematical coordinates
  
  // Draw axes
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--muted');
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-width/2, 0);
  ctx.lineTo(width/2, 0);
  ctx.moveTo(0, -height/2);
  ctx.lineTo(0, height/2);
  ctx.stroke();
  
  // Draw grid
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--border');
  ctx.lineWidth = 0.5;
  for(let x = -width/2; x <= width/2; x += 40){
    ctx.beginPath();
    ctx.moveTo(x, -height/2);
    ctx.lineTo(x, height/2);
    ctx.stroke();
  }
  for(let y = -height/2; y <= height/2; y += 40){
    ctx.beginPath();
    ctx.moveTo(-width/2, y);
    ctx.lineTo(width/2, y);
    ctx.stroke();
  }
  
  // Plot function based on type
  if(plotType === "Function plot"){
    plotFunction(ctx, expr, width, height);
  } else if(plotType === "2D plot"){
    plot2DFunction(ctx, expr, width, height);
  } else if(plotType === "Polar plot"){
    plotPolarFunction(ctx, expr, width, height);
  }
  
  ctx.restore();
}

function plotFunction(ctx, expr, width, height){
  // Simple function plotting for common functions
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent');
  ctx.lineWidth = 2;
  ctx.beginPath();
  
  let firstPoint = true;
  for(let px = -width/2; px <= width/2; px += 2){
    const x = px / 40; // Scale to reasonable coordinate system
    let y = 0;
    
    // Simple function evaluation
    if(expr.includes('sin')){
      y = Math.sin(x);
    } else if(expr.includes('cos')){
      y = Math.cos(x);
    } else if(expr.includes('tan')){
      y = Math.tan(x);
    } else if(expr.includes('x^2') || expr.includes('x²')){
      y = x * x;
    } else if(expr.includes('x^3') || expr.includes('x³')){
      y = x * x * x;
    } else if(expr.includes('sqrt') || expr.includes('√')){
      y = Math.sqrt(Math.abs(x));
    } else if(expr.includes('log')){
      y = Math.log(Math.abs(x) + 1);
    } else if(expr.includes('exp')){
      y = Math.exp(x);
    } else {
      // Default to simple linear or quadratic
      y = x * x - 4;
    }
    
    const py = y * 40; // Scale back to pixels
    
    if(firstPoint){
      ctx.moveTo(px, py);
      firstPoint = false;
    } else {
      ctx.lineTo(px, py);
    }
  }
  
  ctx.stroke();
}

function plot2DFunction(ctx, expr, width, height){
  // 2D parametric plot
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent2');
  ctx.lineWidth = 2;
  ctx.beginPath();
  
  let firstPoint = true;
  for(let t = 0; t <= 4 * Math.PI; t += 0.1){
    let x = Math.cos(t) * 80;
    let y = Math.sin(t) * 80;
    
    if(expr.includes('spiral')){
      const r = t * 10;
      x = Math.cos(t) * r;
      y = Math.sin(t) * r;
    } else if(expr.includes('circle')){
      x = Math.cos(t) * 60;
      y = Math.sin(t) * 60;
    } else if(expr.includes('ellipse')){
      x = Math.cos(t) * 80;
      y = Math.sin(t) * 40;
    }
    
    if(firstPoint){
      ctx.moveTo(x, y);
      firstPoint = false;
    } else {
      ctx.lineTo(x, y);
    }
  }
  
  ctx.stroke();
}

function plotPolarFunction(ctx, expr, width, height){
  // Polar plot
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent3');
  ctx.lineWidth = 2;
  ctx.beginPath();
  
  let firstPoint = true;
  for(let theta = 0; theta <= 2 * Math.PI; theta += 0.05){
    let r = 60;
    
    if(expr.includes('rose')){
      r = 60 * Math.cos(4 * theta);
    } else if(expr.includes('spiral')){
      r = theta * 15;
    } else if(expr.includes('circle')){
      r = 60;
    }
    
    const x = r * Math.cos(theta);
    const y = r * Math.sin(theta);
    
    if(firstPoint){
      ctx.moveTo(x, y);
      firstPoint = false;
    } else {
      ctx.lineTo(x, y);
    }
  }
  
  ctx.stroke();
}

function zoomGraph(direction){
  const canvas = document.getElementById("mathGraph");
  if(!canvas) return;
  
  const currentScale = canvas.dataset.scale || 1;
  const newScale = direction === 'in' ? currentScale * 1.2 : currentScale / 1.2;
  
  canvas.dataset.scale = newScale;
  canvas.style.transform = `scale(${newScale})`;
}

function resetGraph(){
  const canvas = document.getElementById("mathGraph");
  if(!canvas) return;
  
  canvas.dataset.scale = 1;
  canvas.style.transform = 'scale(1)';
}

// ── HISTORY MANAGEMENT ─────────────────────────────────────────────────────
function renderHistory(){
  if(mathHistory.length<2)return;
  const sec=document.getElementById("histSection");
  const items=document.getElementById("histItems");
  if(!sec||!items)return;
  sec.style.display="block";
  items.innerHTML=mathHistory.slice(0,8).map(h=>`
    <div class="hist-item" onclick="usePreset('${escHtml(h.q).replace(/'/g,"\\'")}')">
      <span class="hist-q">${escHtml(h.q)}</span>
      <span class="hist-a">${escHtml((h.a||"").slice(0,30))}${(h.a||"").length>30?"…":""}</span>
    </div>
  `).join("");
}

function usePreset(p){
  const inp=document.getElementById("mathExpr");
  if(inp){inp.value=p;solveMath();}
}

// ── ADVANCED MATH FUNCTIONS ───────────────────────────────────────────────
function evaluateExpression(expr, x = null){
  // Simple expression evaluator (placeholder for more complex math)
  try {
    if(x !== null){
      expr = expr.replace(/x/g, x);
    }
    
    // Handle basic operations
    expr = expr.replace(/sin/g, 'Math.sin');
    expr = expr.replace(/cos/g, 'Math.cos');
    expr = expr.replace(/tan/g, 'Math.tan');
    expr = expr.replace(/log/g, 'Math.log');
    expr = expr.replace(/sqrt/g, 'Math.sqrt');
    expr = expr.replace(/√/g, 'Math.sqrt');
    expr = expr.replace(/\^/g, '**');
    
    return Function('"use strict"; return (' + expr + ')')();
  } catch(e){
    return NaN;
  }
}

function calculateDerivative(expr, point = 0){
  // Numerical derivative calculation
  const h = 0.0001;
  const f1 = evaluateExpression(expr, point - h);
  const f2 = evaluateExpression(expr, point + h);
  return (f2 - f1) / (2 * h);
}

function calculateIntegral(expr, a, b, steps = 1000){
  // Numerical integration using Simpson's rule
  const h = (b - a) / steps;
  let sum = evaluateExpression(expr, a) + evaluateExpression(expr, b);
  
  for(let i = 1; i < steps; i++){
    const x = a + i * h;
    const coeff = i % 2 === 0 ? 2 : 4;
    sum += coeff * evaluateExpression(expr, x);
  }
  
  return sum * h / 3;
}

function solveEquation(expr, initialGuess = 0){
  // Newton-Raphson method for solving equations
  let x = initialGuess;
  const maxIterations = 100;
  const tolerance = 0.0001;
  
  for(let i = 0; i < maxIterations; i++){
    const fx = evaluateExpression(expr, x);
    const dfx = calculateDerivative(expr, x);
    
    if(Math.abs(dfx) < tolerance) break;
    
    const newX = x - fx / dfx;
    
    if(Math.abs(newX - x) < tolerance) return newX;
    x = newX;
  }
  
  return x;
}

// ── MATH CONSTANTS AND FORMULAS ─────────────────────────────────────────────
const MATH_CONSTANTS = {
  PI: Math.PI,
  E: Math.E,
  GOLDEN_RATIO: (1 + Math.sqrt(5)) / 2,
  SQRT2: Math.SQRT2,
  SQRT1_2: Math.SQRT1_2
};

const MATH_FORMULAS = {
  quadratic: "x = (-b ± √(b² - 4ac)) / 2a",
  pythagorean: "a² + b² = c²",
  circle_area: "A = πr²",
  sphere_volume: "V = (4/3)πr³",
  derivative_power: "d/dx(x^n) = nx^(n-1)",
  integral_power: "∫x^n dx = x^(n+1)/(n+1) + C"
};

function getMathConstant(name){
  return MATH_CONSTANTS[name.toUpperCase()] || null;
}

function getMathFormula(type){
  return MATH_FORMULAS[type] || null;
}

// ── UNIT CONVERSIONS ─────────────────────────────────────────────────────
const UNIT_CONVERSIONS = {
  length: {
    meter: { foot: 3.28084, inch: 39.3701, mile: 0.000621371 },
    foot: { meter: 0.3048, inch: 12, mile: 0.000189394 },
    inch: { meter: 0.0254, foot: 0.0833333, mile: 0.0000157828 }
  },
  weight: {
    kg: { lb: 2.20462, oz: 35.274, ton: 0.001 },
    lb: { kg: 0.453592, oz: 16, ton: 0.0005 },
    oz: { kg: 0.0283495, lb: 0.0625, ton: 0.00003125 }
  },
  temperature: {
    celsius: { fahrenheit: (c) => c * 9/5 + 32, kelvin: (c) => c + 273.15 },
    fahrenheit: { celsius: (f) => (f - 32) * 5/9, kelvin: (f) => (f + 459.67) * 5/9 },
    kelvin: { celsius: (k) => k - 273.15, fahrenheit: (k) => k * 9/5 - 459.67 }
  }
};

function convertUnits(value, fromUnit, toUnit, category){
  if(category === 'temperature'){
    return UNIT_CONVERSIONS[category][fromUnit][toUnit](value);
  } else {
    return value * UNIT_CONVERSIONS[category][fromUnit][toUnit];
  }
}

// ── TOOL REGISTRATION ─────────────────────────────────────────────────────
console.log("MathLab loaded");
