import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import OpenAI from 'openai';
const app=express();const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:20*1024*1024}});
app.use(cors({origin:process.env.ALLOWED_ORIGIN||true}));app.use(express.json({limit:'1mb'}));
const client=()=>{if(!process.env.OPENAI_API_KEY)throw new Error('OPENAI_API_KEY is not configured');return new OpenAI({apiKey:process.env.OPENAI_API_KEY})};
const model=process.env.OPENAI_MODEL||'gpt-4.1-mini';
function parseJson(t){let x=t.trim().replace(/^```json\s*/,'').replace(/```$/,'');return JSON.parse(x)}
app.get('/health',(_,res)=>res.json({ok:true,service:'English Speaking Coach API'}));
app.post('/api/transcribe',upload.single('audio'),async(req,res)=>{try{if(!req.file)return res.status(400).json({error:'audio required'});let f=new File([req.file.buffer],req.file.originalname||'speech.webm',{type:req.file.mimetype||'audio/webm'});let out=await client().audio.transcriptions.create({file:f,model:'gpt-4o-mini-transcribe',language:'en'});res.json({text:out.text})}catch(e){res.status(500).json({error:'Transcription failed',detail:e.message})}});
app.post('/api/speaking-feedback',async(req,res)=>{try{const {question,answer,scenario,practiceType}=req.body;if(!answer?.trim())return res.status(400).json({error:'answer required'});const prompt=`You are a supportive English speaking coach for a Thai intermediate learner. Evaluate the learner's response to the question. Return ONLY valid JSON with keys: correctedSentence, whatWasGood, corrections, betterVocabulary, naturalAlternative, pronunciationNote, scores. scores must contain integer 0-100 values for grammar, vocabulary, speaking, communication and pronunciation must be null. IMPORTANT: Do not infer pronunciation quality from transcript text. Set pronunciationNote to explain that actual audio analysis is not available in this text-only evaluation. Explain grammar briefly in learner-friendly Thai. Question: ${question}\nScenario: ${scenario}\nPractice type: ${practiceType}\nLearner answer: ${answer}`;const out=await client().responses.create({model,input:prompt});res.json(parseJson(out.output_text))}catch(e){res.status(500).json({error:'AI feedback failed',detail:e.message})}});
app.post('/api/rewrite',async(req,res)=>{try{const {text,tone='natural'}=req.body;if(!text?.trim())return res.status(400).json({error:'text required'});const out=await client().responses.create({model,input:`Help a Thai learner communicate in natural English. Rewrite the following text in a ${tone} tone. Return ONLY JSON with correctedSentence and explanation. Text: ${text}`});res.json(parseJson(out.output_text))}catch(e){res.status(500).json({error:'Rewrite failed',detail:e.message})}});
app.listen(process.env.PORT||3000,()=>console.log('English Coach API listening'));
