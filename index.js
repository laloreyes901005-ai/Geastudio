import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import XLSX from "xlsx";
import { createClient } from "@supabase/supabase-js";

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 30 * 1024 * 1024 } });
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ONLYOFFICE_URL, ONLYOFFICE_JWT_SECRET, APP_PUBLIC_URL } = process.env;
const supabase = createClient(SUPABASE_URL || "", SUPABASE_SERVICE_ROLE_KEY || "");
const BUCKET = "user-documents";
app.use(cors({ origin: true }));
app.use(express.json({ limit: "2mb" }));

function requireConfig() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !ONLYOFFICE_URL || !ONLYOFFICE_JWT_SECRET || !APP_PUBLIC_URL)
    throw new Error("Faltan variables de entorno del servidor. Revisá el archivo .env.");
}
async function auth(req, res, next) {
  try {
    requireConfig();
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).json({ error: "Iniciá sesión para continuar." });
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: "Sesión inválida o vencida." });
    req.user = data.user; next();
  } catch (e) { res.status(500).json({ error: e.message }); }
}
function objectPath(userId, id, filename) { return `${userId}/${id}/${filename}`; }
async function getOwnedDoc(id, userId) {
  const { data, error } = await supabase.from("documents").select("*").eq("id", id).eq("owner_id", userId).single();
  if (error || !data) throw new Error("Documento no encontrado o no tenés permiso para acceder.");
  return data;
}
app.get("/api/health", (_req,res)=>res.json({ok:true, service:"Excel Web Studio API"}));

app.post("/api/documents", auth, upload.single("file"), async (req,res) => {
  try {
    if (!req.file) return res.status(400).json({error:"No se recibió ningún archivo."});
    const ext = req.file.originalname.split(".").pop().toLowerCase();
    if (!["xlsx","xls","xlsm","ods"].includes(ext)) return res.status(400).json({error:"Formato no admitido."});
    const id = crypto.randomUUID();
    const safeName = req.file.originalname.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0,120);
    const path = objectPath(req.user.id,id,safeName);
    const {error: upErr} = await supabase.storage.from(BUCKET).upload(path,req.file.buffer,{contentType:req.file.mimetype || "application/octet-stream",upsert:false});
    if(upErr) throw upErr;
    const {data,error} = await supabase.from("documents").insert({id,owner_id:req.user.id,name:safeName,storage_path:path,file_ext:ext}).select().single();
    if(error) { await supabase.storage.from(BUCKET).remove([path]); throw error; }
    res.json({id:data.id,name:data.name});
  } catch(e) { res.status(500).json({error:e.message}); }
});

app.post("/api/documents/blank", auth, async (req,res) => {
  try {
    const id=crypto.randomUUID(), name="Libro sin título.xlsx";
    const book=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([[""]]),"Hoja1");
    const buffer=XLSX.write(book,{type:"buffer",bookType:"xlsx"});
    const path=objectPath(req.user.id,id,name);
    const {error:upErr}=await supabase.storage.from(BUCKET).upload(path,buffer,{contentType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    if(upErr) throw upErr;
    const {error}=await supabase.from("documents").insert({id,owner_id:req.user.id,name,storage_path:path,file_ext:"xlsx"});
    if(error) throw error;
    res.json({id,name});
  } catch(e) { res.status(500).json({error:e.message}); }
});

app.get("/api/documents/:id/editor-config", auth, async (req,res) => {
  try {
    const doc=await getOwnedDoc(req.params.id,req.user.id);
    if (!["xlsx","xls","xlsm","ods"].includes(doc.file_ext)) return res.status(400).json({error:"Formato no compatible."});
    const {data,error}=await supabase.storage.from(BUCKET).createSignedUrl(doc.storage_path,60*60);
    if(error) throw error;
    const fileType = doc.file_ext === "xls" ? "xls" : doc.file_ext;
    const key=crypto.createHash("sha256").update(`${doc.id}:${doc.updated_at}`).digest("hex").slice(0,32);
    const config={
      document:{fileType,key,title:doc.name,url:data.signedUrl,permissions:{edit:true,download:true,print:true}},
      documentType:"cell",
      editorConfig:{mode:"edit",lang:"es",callbackUrl:`${APP_PUBLIC_URL}/api/onlyoffice/callback/${doc.id}`,user:{id:req.user.id,name:req.user.email || "Usuario"}},
      height:"100%",width:"100%"
    };
    const token=jwt.sign(config,ONLYOFFICE_JWT_SECRET);
    res.json({id:doc.id,name:doc.name,documentServerUrl:ONLYOFFICE_URL,config:{...config,token}});
  } catch(e) { res.status(404).json({error:e.message}); }
});

app.post("/api/onlyoffice/callback/:id", async (req,res) => {
  try {
    requireConfig();
    const header=req.headers.authorization || "";
    const token=header.replace(/^Bearer\s+/i,"");
    if(!token) return res.status(401).json({error:"Token requerido"});
    jwt.verify(token,ONLYOFFICE_JWT_SECRET);
    const body=req.body || {};
    if ([2,6].includes(body.status) && body.url) {
      // El callback JWT debe validarse antes de descargar la URL del archivo actualizado.
      const response=await fetch(body.url);
      if(!response.ok) throw new Error("ONLYOFFICE no pudo entregar el archivo actualizado.");
      const buffer=Buffer.from(await response.arrayBuffer());
      const docId=req.params.id;
      const {data:doc,error}=await supabase.from("documents").select("*").eq("id",docId).single();
      if(error || !doc) throw new Error("Documento no encontrado.");
      const {error:upErr}=await supabase.storage.from(BUCKET).update(doc.storage_path,buffer,{contentType:"application/octet-stream",upsert:true});
      if(upErr) throw upErr;
      await supabase.from("documents").update({updated_at:new Date().toISOString()}).eq("id",docId);
    }
    res.json({error:0});
  } catch(e) { res.status(403).json({error:e.message}); }
});

app.listen(Number(process.env.PORT || 3001),()=>console.log(`Excel Web Studio API escuchando en ${process.env.PORT || 3001}`));