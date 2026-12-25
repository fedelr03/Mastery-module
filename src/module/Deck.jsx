import { useState, useRef, useEffect } from "react";
import { IconArrowLeft, IconArrowRight } from "../components/icons";
import { MathText } from "./math";
import { YouTubeRecs } from "./parts";

/* The slides are downloaded as a web page, so text written by the AI (or copied from an uploaded
   file) must go in as text. Unescaped, a "<script>" in it would run when the file is opened. */
const esc=(v)=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

/* ═══════════ Slide Deck with single download card ═══════════ */
function InlineDeck({content,t,lang,mt}){
  const slides=[{type:"title",title:content.title,sub:t.slideTitle,idx:0},...(content.keyConcepts||[]).map((c,i)=>({type:"concept",title:c.title,body:c.description,formula:c.formula,idx:i})),...(content.tips||[]).map((tp,i)=>({type:"tip",title:tp.title,body:tp.content,idx:i})),{type:"end",title:t.slideEnd,sub:t.slideEndSub,idx:0}];
  const[cur,setCur]=useState(0);
  const s=slides[cur];

  /* Split body into short bullet points for presentation style */
  const toBullets=(text)=>{
    if(!text)return[];
    /* Split on periods that end a sentence (not abbreviations) */
    const raw=text.split(/(?<=[.!?])\s+/).filter(s=>s.trim().length>5);
    /* Take max 4 bullets, keep them short */
    return raw.slice(0,4).map(b=>b.trim().replace(/\.$/,""));
  };

  /* ═══ Math-to-HTML converter: replicates MathText rendering as inline CSS HTML ═══ */
  const mathToHTML=(text)=>{
    if(!text)return"";
    let s=esc(text);
    /* Combining marks: x̄ → styled overline */
    s=s.replace(/([a-zA-Z\u03B1-\u03C9])(\u0304)/g,'<span style="text-decoration:overline;text-decoration-thickness:1.5px;padding:0 1px">$1</span>');
    s=s.replace(/([a-zA-Z\u03B1-\u03C9])(\u0302)/g,'<span style="display:inline-block;position:relative;padding:0 1px">$1<span style="position:absolute;top:-0.35em;left:50%;transform:translateX(-50%);font-size:0.65em">\u0302</span></span>');
    /* Radicals: √{content} → √ with overline bar */
    s=s.replace(/\u221A\{([^}]+)\}/g,'<span style="display:inline-flex;align-items:flex-end;vertical-align:middle;margin:0 2px"><span style="font-size:1.2em;font-family:serif;position:relative;top:-0.05em">\u221A</span><span style="display:inline-flex;align-items:center;border-top:1.8px solid currentColor;padding:1px 4px 0 3px;margin-left:-1px;line-height:1.25">$1</span></span>');
    /* Balanced-paren fractions: walk the string to find (num)/(den) with any nesting */
    const fb=(str,start)=>{if(str[start]!=="(")return-1;let d=0;for(let i=start;i<str.length;i++){if(str[i]==="(")d++;if(str[i]===")")d--;if(d===0)return i;}return-1;};
    let out="",i=0;
    while(i<s.length){
      if(s[i]==="("){
        const close=fb(s,i);
        if(close>i+1){
          let after=close+1;
          /* Check for superscripts between ) and / */
          const supC="\u00B2\u00B3\u2074\u2075\u2076\u2077\u2078\u2079\u207F\u207A\u207B";
          while(after<s.length&&supC.includes(s[after]))after++;
          if(after<s.length&&s[after]==="/"){
            const slash=after;
            const numStr=s.slice(i+1,close)+s.slice(close+1,slash);
            let denStr=null,denEnd=slash+1;
            if(slash+1<s.length&&s[slash+1]==="("){
              const cd=fb(s,slash+1);
              if(cd>slash+2){denStr=s.slice(slash+2,cd);denEnd=cd+1;}
            }
            if(!denStr){
              /* Token denominator */
              let j=slash+1;
              const tokRe=/[\w\u00B2\u00B3\u03B1-\u03C9\u0394\u03A3\u03A9\u03C0\u221A\u00B9\u2074-\u2079\u207F\u2070\u2080-\u2089\u2099\u0304\u0302\u00D7.\u2032\u2033\u2212,]/;
              while(j<s.length&&tokRe.test(s[j]))j++;
              /* Also consume a following (…) so P(B), f(x), P(A|B) are treated as one token */
              if(j>slash+1&&j<s.length&&s[j]==="("){
                const cd=fb(s,j);
                if(cd>j){j=cd+1;}
              }
              if(j>slash+1){denStr=s.slice(slash+1,j);denEnd=j;}
            }
            if(denStr){
              const fracCSS="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 3px;line-height:1.1;font-size:0.88em";
              const lineCSS="width:100%;height:1.5px;background:currentColor;margin:2px 0;border-radius:1px";
              out+='<span style="'+fracCSS+'"><span style="padding:0 4px">'+numStr+'</span><span style="'+lineCSS+'"></span><span style="padding:0 4px">'+denStr+'</span></span>';
              i=denEnd;continue;
            }
          }
        }
      }
      out+=s[i];i++;
    }
    s=out;
    /* Simple token/token fractions (dy/dx, σ/μ, etc.) — skip pure numbers like 50,000/25,000 */
    const tokP="[a-zA-Z0-9\u00B2\u00B3\u03B1-\u03C9\u03C0\u0394\u00D7,]+";
    const simpleRe=new RegExp("(?<![a-zA-Z\u03B1-\u03C9])("+tokP+")/("+tokP+")(?![a-zA-Z\u03B1-\u03C9])","g");
    const pureNum2=/^[\d,.\s]+$/;
    s=s.replace(simpleRe,(m,a,b)=>{
      if(/^(true|false|and|or|yes|no|if|of|is|it|to|in|on|up)$/i.test(a))return m;
      if(pureNum2.test(a)&&pureNum2.test(b))return m;/* skip 50,000/25,000 */
      const fracCSS="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 3px;line-height:1.1;font-size:0.88em";
      const lineCSS="width:100%;height:1.5px;background:currentColor;margin:2px 0;border-radius:1px";
      return'<span style="'+fracCSS+'"><span style="padding:0 4px">'+a+'</span><span style="'+lineCSS+'"></span><span style="padding:0 4px">'+b+'</span></span>';
    });
    /* Bold and underline */
    s=s.replace(/\*\*([^*]+)\*\*/g,'<strong style="font-weight:700">$1</strong>');
    s=s.replace(/__([^_]+)__/g,'<span style="text-decoration:underline;text-decoration-color:rgba(232,148,10,0.4);text-underline-offset:2px">$1</span>');
    /* Newlines */
    s=s.replace(/\n/g,"<br/>");
    return s;
  };

  const buildSlideHTML=()=>{
    const ac=mt.btnBg||"#ff8f1c";
    const bulletSplit=(text)=>{if(!text)return[];return text.split(/(?<=[.!?])\s+/).filter(s=>s.trim().length>5).slice(0,4).map(b=>b.trim().replace(/\.$/,""));};
    let html=`<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com"><title>${esc(content.title||"Slides")}</title>
<link href="https://fonts.googleapis.com/css2?family=Besley:wght@500;900&family=Caveat+Brush&family=Hanken+Grotesk:wght@400;700&display=swap" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}
body{font-family:'Hanken Grotesk',system-ui,sans-serif;background:#fff;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.slide{width:100vw;min-height:100vh;display:flex;flex-direction:column;position:relative;background:#fff;page-break-inside:avoid;page-break-after:always}
.slide.cover{background:${ac};color:${mt.btnText||"#111"}}
.slide.board{background:#1d4a3c;color:#f4f3ea;border-bottom:18px solid #a86a35}
.num{position:absolute;bottom:26px;right:40px;font-size:17px;opacity:.75}
.left{flex:1;display:flex;flex-direction:column;justify-content:center;padding:56px 8vw}
.title{font-family:'Besley',Georgia,serif;font-size:clamp(48px,9vw,120px);font-weight:900;line-height:1.02;letter-spacing:-.035em}
.subtitle{font-size:26px;margin-top:24px}
.slide-title{font-family:'Besley',Georgia,serif;font-size:clamp(34px,5vw,62px);font-weight:900;line-height:1.08;letter-spacing:-.025em;margin-bottom:28px}
.board .slide-title{font-family:'Caveat Brush',cursive;font-weight:400;letter-spacing:0;font-size:clamp(42px,6vw,76px)}
.line{font-size:25px;line-height:1.5;padding:12px 0;border-top:1px solid rgba(127,127,127,.45);max-width:42em}
.formula-box{font-family:'Besley',Georgia,serif;font-size:32px;color:#ffb65f;line-height:1.7;margin-top:26px;white-space:pre-wrap;word-break:break-word}
@media print{
  body{background:#fff}
  .slide{min-height:100vh;page-break-inside:avoid;page-break-after:always;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  @page{size:landscape;margin:0}
}
</style></head><body>`;

    slides.forEach((sl,si)=>{
      const kind=sl.type==="concept"?"board":sl.type==="tip"?"":"cover";
      html+=`<div class="slide ${kind}"><span class="num">${si+1} / ${slides.length}</span><div class="left">`;
      if(kind==="cover"){
        html+=`<h2 class="title">${esc(sl.title)}</h2><p class="subtitle">${esc(sl.sub)}</p>`;
      }else{
        html+=`<h3 class="slide-title">${sl.type==="concept"?mathToHTML(sl.title):esc(sl.title)}</h3>`;
        bulletSplit(sl.body).forEach(b=>{html+=`<p class="line">${mathToHTML(b)}</p>`;});
        if(sl.formula)html+=`<div class="formula-box">${mathToHTML(sl.formula)}</div>`;
      }
      html+=`</div>`;
      html+=`</div>`;
    });

    html+=`</body></html>`;
    return html;
  };

  const[dlError,setDlError]=useState("");
  const dlRef=useRef(null);
  const[dlData,setDlData]=useState(null);
  const doDownload=()=>{
    setDlError("");
    try{
      const html=buildSlideHTML();
      const href=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));
      const name=(String(content.title||"").replace(/[^\p{L}\p{N}\s]/gu,"").trim().replace(/\s+/g,"_")||"slides")+".html";
      setDlData({href,name});
    }catch(e){console.error("Download error:",e);setDlError(e.message||"Error");}
  };
  /* Auto-click the hidden link once data is ready */
  useEffect(()=>{if(dlData&&dlRef.current){dlRef.current.click();setTimeout(()=>{URL.revokeObjectURL(dlData.href);setDlData(null);},1500);}},[dlData]);

  const kind=s.type==="concept"?" board":s.type==="tip"?"":" is-cover";
  return <div>
    <div className="sec-head"><h2>{t.summaryDeck}</h2></div>
    <div className={"slide"+kind} key={cur}>
      <h3>{s.type==="concept"?<MathText>{s.title}</MathText>:s.title}</h3>
      {s.sub&&<p>{s.sub}</p>}
      {(s.type==="concept"||s.type==="tip")&&<ul>{toBullets(s.body).map((b,bi)=><li key={bi}><MathText>{b}</MathText></li>)}</ul>}
      {s.formula&&<div className="formula"><MathText>{s.formula}</MathText></div>}
    </div>
    <div className="slide-nav">
      <button type="button" className="btn btn-ghost" disabled={cur===0} aria-label={lang==="es"?"Anterior":"Previous"} onClick={()=>setCur(cur-1)}><IconArrowLeft/></button>
      <span>{cur+1} / {slides.length}</span>
      <button type="button" className="btn btn-ghost" disabled={cur===slides.length-1} aria-label={lang==="es"?"Siguiente":"Next"} onClick={()=>setCur(cur+1)}><IconArrowRight/></button>
      <button type="button" className="btn btn-sub" onClick={doDownload}>{t.downloadSlides}</button>
      {dlError&&<span className="alert alert-error">{dlError}</span>}
    </div>
    {/* Hidden download link — auto-clicked by useEffect */}
    {dlData&&<a ref={dlRef} href={dlData.href} download={dlData.name} style={{display:"none"}}/>}
    <YouTubeRecs searches={content.youtubeSearches} t={t} lang={lang}/>
  </div>;
}


export default InlineDeck;
