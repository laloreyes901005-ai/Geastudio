import React, { useEffect, useRef, useState } from "react";
import { supabase, configReady } from "./supabase";

const API = import.meta.env.VITE_API_URL || "http://localhost:3001";

function App() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [docs, setDocs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [activeDoc, setActiveDoc] = useState(null);
  const editorRef = useRef(null);
  const editorInstance = useRef(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setActiveDoc(null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function authSubmit(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const result = authMode === "signup"
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (authMode === "signup" && !result.data.session) setMessage("Cuenta creada. Revisá tu correo para confirmar el registro.");
      else setMessage("Sesión iniciada correctamente.");
    } catch (err) { setMessage(err.message); }
    finally { setBusy(false); }
  }

  async function loadDocs() {
    if (!session) return;
    const { data, error } = await supabase.from("documents").select("id,name,created_at,updated_at").order("updated_at", { ascending: false });
    if (error) setMessage(error.message); else setDocs(data || []);
  }
  useEffect(() => { loadDocs(); }, [session]);

  async function uploadFile(file) {
    if (!file || !session) return;
    if (!/\.(xlsx|xls|xlsm|ods)$/i.test(file.name)) { setMessage("Formato no admitido. Subí un archivo XLSX, XLS, XLSM u ODS."); return; }
    setBusy(true); setMessage("");
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/api/documents`, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` }, body: form });
      const body = await res.json(); if (!res.ok) throw new Error(body.error || "No se pudo subir el archivo.");
      await loadDocs(); setMessage("Archivo subido a tu espacio privado.");
    } catch (e) { setMessage(e.message); } finally { setBusy(false); }
  }

  async function createWorkbook() {
    setBusy(true); setMessage("");
    try {
      const res = await fetch(`${API}/api/documents/blank`, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } });
      const body = await res.json(); if (!res.ok) throw new Error(body.error || "No se pudo crear el libro.");
      await loadDocs(); openDocument(body.id);
    } catch (e) { setMessage(e.message); } finally { setBusy(false); }
  }

  async function openDocument(id) {
    setBusy(true); setMessage("");
    try {
      const res = await fetch(`${API}/api/documents/${id}/editor-config`, { headers: { Authorization: `Bearer ${session.access_token}` } });
      const body = await res.json(); if (!res.ok) throw new Error(body.error || "No se pudo abrir el documento.");
      setActiveDoc(body);
    } catch (e) { setMessage(e.message); } finally { setBusy(false); }
  }

  useEffect(() => {
    if (!activeDoc || !editorRef.current) return;
    let cancelled = false;
    const scriptId = "onlyoffice-api";
    const start = () => {
      if (cancelled || !window.DocsAPI || !editorRef.current) return;
      if (editorInstance.current) { editorInstance.current.destroyEditor(); editorInstance.current = null; }
      editorInstance.current = new window.DocsAPI.DocEditor(editorRef.current, activeDoc.config);
    };
    let script = document.getElementById(scriptId);
    if (script && window.DocsAPI) start();
    else {
      if (!script) {
        script = document.createElement("script"); script.id = scriptId;
        script.src = `${activeDoc.documentServerUrl}/web-apps/apps/api/documents/api.js`;
        script.onload = start; script.onerror = () => setMessage("No se pudo conectar con ONLYOFFICE Document Server.");
        document.body.appendChild(script);
      } else script.addEventListener("load", start, { once: true });
    }
    return () => { cancelled = true; if (editorInstance.current) { editorInstance.current.destroyEditor(); editorInstance.current = null; } };
  }, [activeDoc]);

  async function deleteDocument(id) {
    if (!confirm("¿Eliminar este documento? Esta acción no se puede deshacer.")) return;
    const { error } = await supabase.from("documents").delete().eq("id", id);
    if (error) setMessage(error.message); else { setDocs(docs.filter(d => d.id !== id)); setMessage("Documento eliminado."); }
  }

  if (!configReady) return <main className="setup"><div className="brand-mark">▦</div><h1>Excel Web Studio</h1><p>Falta configurar Supabase para iniciar.</p><p>Copiá <code>.env.example</code> a <code>.env</code> y completá las variables indicadas en el README.</p></main>;

  if (!session) return <main className="auth-shell"><section className="auth-card">
    <div className="brand-mark">▦</div><p className="eyebrow">TU ESPACIO DE TRABAJO</p><h1>Excel Web Studio</h1>
    <p className="muted">Tus planillas, disponibles desde cualquier lugar.</p>
    <form onSubmit={authSubmit}>
      <label>Correo electrónico<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@correo.com" /></label>
      <label>Contraseña<input type="password" required minLength="8" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" /></label>
      <button className="primary" disabled={busy}>{busy ? "Procesando…" : authMode === "login" ? "Iniciar sesión" : "Crear cuenta"}</button>
    </form>
    <button className="link" onClick={()=>setAuthMode(authMode === "login" ? "signup" : "login")}>{authMode === "login" ? "¿No tenés cuenta? Registrate" : "Ya tengo una cuenta. Iniciar sesión"}</button>
    {message && <p className="notice">{message}</p>}
    <small>Al registrarte, tus documentos se guardarán en un espacio privado.</small>
  </section></main>;

  return <main className="app-shell">
    <header className="topbar"><div className="brand"><span className="brand-mark small">▦</span><span>Excel Web Studio</span></div><div className="user-area"><span>{session.user.email}</span><button className="ghost" onClick={()=>supabase.auth.signOut()}>Salir</button></div></header>
    {activeDoc ? <section className="editor-view">
      <div className="editor-head"><button className="ghost" onClick={()=>{setActiveDoc(null);loadDocs();}}>← Mis archivos</button><strong>{activeDoc.name}</strong><span className="muted">Los cambios se guardan mediante el servidor de documentos.</span></div>
      <div ref={editorRef} className="onlyoffice-frame" />
    </section> : <section className="dashboard">
      <div className="welcome"><div><p className="eyebrow">PANEL PERSONAL</p><h1>Mis documentos</h1><p className="muted">Creá una planilla o abrí un archivo Excel existente.</p></div>
        <div className="actions"><button className="primary" disabled={busy} onClick={createWorkbook}>＋ Nuevo libro</button><label className="secondary upload">↑ Subir Excel<input type="file" accept=".xlsx,.xls,.xlsm,.ods" onChange={e=>uploadFile(e.target.files?.[0])} /></label></div>
      </div>
      {message && <p className="notice">{message}</p>}
      <div className="section-title"><h2>Archivos recientes</h2><button className="link" onClick={loadDocs}>Actualizar</button></div>
      {docs.length === 0 ? <div className="empty"><div className="empty-icon">▤</div><h3>Tu espacio está vacío</h3><p>Subí una planilla Excel o creá un libro nuevo para comenzar.</p></div> :
      <div className="file-list">{docs.map(doc=><article className="file-row" key={doc.id}><div className="file-icon">X</div><div className="file-info"><strong>{doc.name}</strong><small>Modificado: {new Date(doc.updated_at || doc.created_at).toLocaleString()}</small></div><button className="secondary" onClick={()=>openDocument(doc.id)}>Abrir</button><button className="icon-button" title="Eliminar" onClick={()=>deleteDocument(doc.id)}>⋯</button></article>)}</div>}
      {busy && <p className="muted">Procesando…</p>}
    </section>}
    <footer>Excel Web Studio · Tus archivos son privados y están asociados a tu cuenta.</footer>
  </main>;
}
export default App;