/* ═══════════ Sanitize AI thinking-out-loud from MC explanations ═══════════
   Fixes two Haiku symptoms that sometimes slip past the prompt:
   1. Reasoning trails bleed into the explanation field
      (e.g. "...espera, revisá: 2t+2 en t=3 es 8. La respuesta correcta es 8 ms, que es index 1.")
   2. correctIndex mismatches the option the prose reasoning actually endorses.

   Strategy:
   - Look for "index N" / "índice N" (0-indexed) — most reliable when present.
   - Fall back to "la opción correcta es la N" (1-indexed).
   - Fall back to "la respuesta correcta es <value>" when it equals exactly one option.
   - If any hint yields a valid index that differs from correctIndex, override.
   - Always strip the reasoning trail from the explanation text.                          */
/* The trail only counts when it starts a new clause and reads like someone changing their mind.
   "espera" or "wait" inside a normal sentence ("el valor que se espera", "customers wait 5 minutes")
   is part of the explanation and must stay. */
const REASONING_TRAIL_RE=/(?:^|[.,;:!?…—–(]|\s-)\s*[¡¿(]*(?:pero\s+|but\s+|no,?\s+)?(?:esper[aá]\s*(?=[,.:;!…]|$)|wait\s*(?=[,.:;!…]|$)|wait\s+let\s+me|h+m+\b|no,?\s+la\s+respuesta\s+es|cambiando\s+(?:la\s+respuesta|a\s+)|re[-\s]?c[aá]lculo\s*:|recalculo\s*[,:]|revis[aá](?:ndolo|ndo)?\s*[,:]|actualizo\s|actually,|let\s+me\s+(?:recheck|re-check|verify|double)|hold\s+on\b)[\s\S]*$/i;
const INDEX_HINT_RE=/(?:\b(?:que\s+)?es\s+(?:el\s+)?|\b(?:which\s+)?is\s+|\bcorrect\s?)(?:index|[ií]ndice)\s*(\d)\b(?!\s*[.,]\d|\s*%)/i;
const OPTION_HINT_RE=/\b(?:opci[oó]n\s+correcta\s+es\s+(?:la\s+)?(?:opci[oó]n\s+)?|correct\s+option\s+is\s+(?:option\s+)?)(\d)\b(?!\s*[.,]\d|\s*%)/i;
const ANSWER_HINT_RE=/\b(?:la\s+respuesta\s+correcta\s+es|the\s+correct\s+answer\s+is|respuesta\s*[:=]|answer\s*[:=])\s+([^.,;\n]{1,40}?)(?=[.,;\n]|\s+(?:que\s+es|which\s+is)|$)/i;

function sanitizeMCQuestion(q){
  if(!q||typeof q!=="object"||q.type!=="mc"||!Array.isArray(q.options)||q.options.length<2)return q;
  const origExpl=typeof q.explanation==="string"?q.explanation:"";
  const curIdx=parseInt(q.correctIndex,10);
  let intendedIdx=null;

  /* Only second-guess correctIndex when the explanation says so. A number or percentage that
     merely appears in the text is not evidence: it used to turn right answers into wrong ones. */

  /* Heuristic 1: explicit 0-indexed "index N", said about the answer */
  const m1=origExpl.match(INDEX_HINT_RE);
  if(m1){const n=parseInt(m1[1],10);if(n>=0&&n<q.options.length)intendedIdx=n;}

  /* Heuristic 2: 1-indexed "la opción correcta es la N" (only if index hint absent) */
  if(intendedIdx===null){
    const m2=origExpl.match(OPTION_HINT_RE);
    if(m2){const n=parseInt(m2[1],10);if(n>=1&&n<=q.options.length)intendedIdx=n-1;}
  }

  /* Heuristic 3: "la respuesta correcta es X" where X is exactly one of the options */
  if(intendedIdx===null){
    const m3=origExpl.match(ANSWER_HINT_RE);
    if(m3){
      const norm=(s)=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[\s.,;]+$/,"").trim();
      const nh=norm(m3[1]);
      const hits=nh?q.options.map((opt,i)=>({i,v:norm(opt)})).filter(c=>c.v===nh):[];
      if(hits.length===1)intendedIdx=hits[0].i;
    }
  }

  /* Strip the reasoning trail regardless (even if no index hint was found) */
  let cleaned=origExpl.replace(REASONING_TRAIL_RE,"").trim();
  /* Also strip lone trailing "pero" / "but" that marks an abruptly cut reasoning trail */
  cleaned=cleaned.replace(/,?\s*\bpero\b\s*\.?\s*$/i,"").trim();
  cleaned=cleaned.replace(/,?\s*\bbut\b\s*\.?\s*$/i,"").trim();
  /* Safety: never blank out the explanation — if cleaning ate everything, restore */
  if(!cleaned||cleaned.length<3)cleaned=origExpl;

  const out={...q,explanation:cleaned};
  /* Only override correctIndex if intended differs AND is in range */
  if(intendedIdx!==null&&intendedIdx!==curIdx&&intendedIdx>=0&&intendedIdx<q.options.length){
    out.correctIndex=intendedIdx;
  }
  return out;
}

/* ═══════════ Make every question answerable ═══════════
   The AI sometimes leaves out "type", sends "true" as text or gives an index that doesn't exist.
   Those questions could never be answered right (or weren't counted). Fix what can be fixed and
   drop what can't. */
function normalizeQuestions(arr){
  if(!Array.isArray(arr))return arr;
  return arr.map((q)=>{
    if(!q||typeof q!=="object")return null;
    const type=q.type||(Array.isArray(q.options)?"mc":q.statement!==undefined?"tf":q.problem!==undefined?"solve":null);
    if(type==="mc"){
      const n=parseInt(q.correctIndex,10);
      if(!q.question||!Array.isArray(q.options)||q.options.length<2||!(n>=0&&n<q.options.length))return null;
      return{...q,type,correctIndex:n};
    }
    if(type==="tf"){
      const a=typeof q.answer==="string"?q.answer.trim().toLowerCase():q.answer;
      const answer=a===true||a==="true"||a==="verdadero"?true:a===false||a==="false"||a==="falso"?false:null;
      return q.statement&&answer!==null?{...q,type,answer}:null;
    }
    return type==="solve"&&q.problem?{...q,type}:null;
  }).filter(Boolean);
}

function sanitizeAllMC(parsed){
  if(!parsed||typeof parsed!=="object")return parsed;
  const walk=(arr)=>Array.isArray(arr)?normalizeQuestions(arr.map(sanitizeMCQuestion)):arr;
  const out={...parsed};
  if(out.quiz)out.quiz=walk(out.quiz);
  if(out.exam)out.exam=walk(out.exam);
  if(out.examChallenge)out.examChallenge=walk(out.examChallenge);
  return out;
}

/* ═══════════ Shuffle MC options so correct answer isn't always A ═══════════ */
function shuffleMC(data){
  if(!data)return data;
  const d={...data};
  const shuffleQuestions=(qs)=>{
    if(!Array.isArray(qs))return qs;
    return qs.map(q=>{
      if(q.type!=="mc"||!Array.isArray(q.options)||q.options.length<2)return q;
      const indices=[...Array(q.options.length).keys()];
      /* Fisher-Yates shuffle */
      for(let i=indices.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[indices[i],indices[j]]=[indices[j],indices[i]];}
      const newOpts=indices.map(i=>q.options[i]);
      const newIdx=indices.indexOf(parseInt(q.correctIndex,10));
      return{...q,options:newOpts,correctIndex:newIdx};
    });
  };
  if(d.quiz)d.quiz=shuffleQuestions(d.quiz);
  if(d.exam)d.exam=shuffleQuestions(d.exam);
  if(d.examChallenge)d.examChallenge=shuffleQuestions(d.examChallenge);
  return d;
}

export { sanitizeMCQuestion, normalizeQuestions, sanitizeAllMC, shuffleMC };
