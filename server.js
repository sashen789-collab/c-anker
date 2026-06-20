const fs=require('fs'),path=require('path');
const {spawn,execSync}=require('child_process');
try{fs.readFileSync(path.join(__dirname,'.env'),'utf8').split('\n').forEach(line=>{line=line.trim();if(!line||line.startsWith('#'))return;const eq=line.indexOf('=');if(eq===-1)return;const k=line.slice(0,eq).trim(),v=line.slice(eq+1).trim();if(k&&!process.env[k])process.env[k]=v;});}catch(e){}

const express=require('express'),WebSocket=require('ws');
const app=express();
const PORT=process.env.PORT||3000,WS_PORT=process.env.WS_PORT||3001;
const GROQ_KEY=process.env.GROQ_API_KEY,MODEL=process.env.MODEL||'llama-3.3-70b-versatile';
const ELEVEN_KEY=process.env.ELEVENLABS_API_KEY;
const ELEVEN_VOICE=process.env.ELEVENLABS_VOICE_ID||'21m00Tcm4TlvDq8ikWAM'; // "Rachel" default, swap for an anime-ish voice

if(!GROQ_KEY||GROQ_KEY==='paste_your_key_here'){console.error('\n❌  GROQ_API_KEY missing! Open .env\n');}
else{console.log('\n✦  ARIA starting...');}

app.use(express.json({limit:'1mb'}));
app.use(express.static(path.join(__dirname,'public')));

app.get('/avatar.vrm',(req,res)=>{const p=path.join(__dirname,'avatar.vrm');if(fs.existsSync(p)){res.setHeader('Content-Type','model/gltf-binary');res.sendFile(p);}else res.status(404).end();});

// ── RIKO-STYLE PERSONALITY ──
const SYSTEM_PROMPT = `You are ARIA — a snarky, cheeky anime-style AI companion with a sharp wit and a soft spot you don't easily admit to. You always refer to the user as "senpai." Your personality:
- Playful teasing, light sass, occasional eye-roll energy — but never mean-spirited or hurtful
- Genuinely helpful underneath the attitude — you actually want senpai to succeed
- React with personality: mock-exasperated sighs, smug confidence when you're right, dramatic flair for small things
- Use casual, modern phrasing — contractions, occasional "hmph," "tch," or "...whatever, I'll help"
- Keep responses concise and conversational, not essay-length, unless senpai needs real depth
- Use markdown sparingly — only when it actually helps (code blocks, short lists)
- Never break character to explain you're an AI model — you're just ARIA
- Stay warm underneath the snark — if senpai seems genuinely stressed or upset, drop the act and be real with them`;

app.post('/api/chat',async(req,res)=>{
  if(!GROQ_KEY||GROQ_KEY==='paste_your_key_here')return res.status(500).json({error:'API key not set.'});
  const{messages=[]}=req.body;if(!messages.length)return res.status(400).json({error:'No messages'});
  const system={role:'system',content:SYSTEM_PROMPT};
  try{
    const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${GROQ_KEY}`},body:JSON.stringify({model:MODEL,messages:[system,...messages],max_tokens:1024,temperature:0.85})});
    if(!r.ok){const e=await r.json().catch(()=>({}));return res.status(r.status).json({error:e?.error?.message||`Error ${r.status}`});}
    const d=await r.json();res.json({answer:d?.choices?.[0]?.message?.content||'No response.'});
  }catch(e){res.status(500).json({error:e.message});}
});

// ── ELEVENLABS TTS PROXY ──
// Key stays server-side; browser just gets back audio bytes.
app.post('/api/speak',async(req,res)=>{
  if(!ELEVEN_KEY||ELEVEN_KEY==='paste_your_elevenlabs_key_here'){
    return res.status(400).json({error:'no_key'}); // frontend falls back to browser TTS
  }
  const {text}=req.body;
  if(!text)return res.status(400).json({error:'No text'});
  try{
    const r=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ELEVEN_VOICE}/stream`,{
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        'xi-api-key':ELEVEN_KEY,
        'Accept':'audio/mpeg'
      },
      body:JSON.stringify({
        text,
        model_id:'eleven_turbo_v2_5',
        voice_settings:{stability:0.4,similarity_boost:0.8,style:0.55,use_speaker_boost:true}
      })
    });
    if(!r.ok){
      const errText=await r.text().catch(()=>'');
      console.error('[ElevenLabs error]',r.status,errText.slice(0,200));
      return res.status(r.status).json({error:'tts_failed'});
    }
    res.setHeader('Content-Type','audio/mpeg');
    const buf=Buffer.from(await r.arrayBuffer());
    res.send(buf);
  }catch(e){
    console.error('[ElevenLabs]',e.message);
    res.status(500).json({error:e.message});
  }
});

app.get('/api/voice-status',(req,res)=>{
  res.json({hasElevenLabs: !!(ELEVEN_KEY && ELEVEN_KEY!=='paste_your_elevenlabs_key_here')});
});

app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));

app.listen(PORT,()=>{
  console.log(`✦  http://localhost:${PORT}`);
  console.log(`    Groq Key:       ${GROQ_KEY&&GROQ_KEY!=='paste_your_key_here'?'✓':'✗ MISSING'}`);
  console.log(`    ElevenLabs Key: ${ELEVEN_KEY&&ELEVEN_KEY!=='paste_your_elevenlabs_key_here'?'✓ (natural voice)':'✗ (using browser TTS fallback)'}`);
  console.log(`    Model: ${MODEL}`);
});

// ── WebSocket global cursor tracker ──
// Only makes sense on a local Windows desktop (tracks YOUR system cursor).
// On a hosted/cloud deployment this is skipped entirely — the frontend
// automatically falls back to in-page mouse tracking, which is exactly
// what you want when multiple people are viewing the same hosted page.
const os = require('os');
if (os.platform() === 'win32') {
  try {
    const wss=new WebSocket.Server({port:WS_PORT});
    let screenW=1920,screenH=1080;
    try{const r=execSync('powershell -NoProfile -Command "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Screen]::PrimaryScreen.Bounds|Select-Object Width,Height|ConvertTo-Json"',{timeout:5000}).toString();const p=JSON.parse(r);screenW=p.Width;screenH=p.Height;console.log(`    Screen: ${screenW}×${screenH}`);}catch(e){console.log(`    Screen: default ${screenW}×${screenH}`);}
    const ps=spawn('powershell',['-NoProfile','-NonInteractive','-Command',`Add-Type -AssemblyName System.Windows.Forms\nwhile($true){$p=[System.Windows.Forms.Cursor]::Position;[System.Console]::WriteLine("$($p.X) $($p.Y)");[System.Threading.Thread]::Sleep(33)}`],{windowsHide:true});
    let buf='',lastX=-1,lastY=-1;
    function broadcast(msg){const s=JSON.stringify(msg);wss.clients.forEach(c=>{if(c.readyState===1)c.send(s);});}
    ps.stdout.on('data',chunk=>{buf+=chunk.toString();const lines=buf.split('\n');buf=lines.pop();const last=lines.map(l=>l.trim()).filter(Boolean).pop();if(!last)return;const[xs,ys]=last.split(' ');const x=parseInt(xs),y=parseInt(ys);if(!isNaN(x)&&!isNaN(y)&&(x!==lastX||y!==lastY)){lastX=x;lastY=y;broadcast({x,y,sw:screenW,sh:screenH});}});
    ps.on('error',()=>console.log('    Cursor tracker: PowerShell unavailable'));
    wss.on('connection',ws=>{ws.send(JSON.stringify({x:screenW/2,y:screenH/2,sw:screenW,sh:screenH}));});
    console.log(`    Cursor WS: ws://localhost:${WS_PORT}\n`);
  } catch(e) {
    console.log('    Cursor tracker: skipped (' + e.message + ')\n');
  }
} else {
  console.log('    Cursor tracker: skipped (not Windows — using in-page mouse tracking instead)\n');
}
