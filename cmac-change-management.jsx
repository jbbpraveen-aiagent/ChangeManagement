import { useState, useEffect, useCallback, useRef } from "react";

const FONT = "'Calibri', 'Segoe UI', sans-serif";

const STATUSES = [
  { key: "new",            label: "New",                icon: "◆", color: "#38bdf8", glow: "rgba(56,189,248,0.35)"  },
  { key: "in_progress",    label: "In Progress",        icon: "▶", color: "#a78bfa", glow: "rgba(167,139,250,0.35)" },
  { key: "dev_completed",  label: "Dev Completed",      icon: "✦", color: "#fbbf24", glow: "rgba(251,191,36,0.35)"  },
  { key: "test_ongoing",   label: "Test Ongoing",       icon: "⟳", color: "#fb923c", glow: "rgba(251,146,60,0.35)"  },
  { key: "test_completed", label: "Test Completed",     icon: "✔", color: "#c084fc", glow: "rgba(192,132,252,0.35)" },
  { key: "prod_release",   label: "Production Release", icon: "★", color: "#34d399", glow: "rgba(52,211,153,0.35)"  },
];

const PRIORITIES = [
  { key: "low",    label: "Low",    color: "#34d399", bg: "rgba(52,211,153,0.12)"  },
  { key: "medium", label: "Medium", color: "#fbbf24", bg: "rgba(251,191,36,0.12)"  },
  { key: "high",   label: "High",   color: "#f87171", bg: "rgba(248,113,113,0.12)" },
];

const S = Object.fromEntries(STATUSES.map(s => [s.key, s]));
const P = Object.fromEntries(PRIORITIES.map(p => [p.key, p]));

function genCRN() { return `CR-${Date.now().toString().slice(-6)}`; }
function hexToRgb(hex) {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? `${parseInt(r[1],16)},${parseInt(r[2],16)},${parseInt(r[3],16)}` : "255,255,255";
}

export default function App() {
  const [changes, setChanges]               = useState([]);
  const [view, setView]                     = useState("dashboard");
  const [detailId, setDetailId]             = useState(null);
  const [filterStatus, setFilterStatus]     = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [toast, setToast]                   = useState(null);
  const [shareModal, setShareModal]         = useState(false);
  const [statusModal, setStatusModal]       = useState(null);
  const [statusComment, setStatusComment]   = useState("");
  const [loading, setLoading]               = useState(true);
  const [form, setForm] = useState({ title:"", description:"", priority:"medium", deadline:"", comments:"", link:"" });

  useEffect(() => {
    (async () => {
      try {
        const r = await window.storage.get("cmac_v2", true);
        if (r?.value) setChanges(JSON.parse(r.value));
      } catch {}
      setLoading(false);
    })();
  }, []);

  const save = useCallback(async (data) => {
    try { await window.storage.set("cmac_v2", JSON.stringify(data), true); } catch {}
  }, []);

  const flash = (msg, color = "#38bdf8") => {
    setToast({ msg, color });
    setTimeout(() => setToast(null), 2800);
  };

  const handleCreate = async () => {
    if (!form.title.trim()) return flash("Title is required!", "#f87171");
    const cr = {
      id: Date.now(), crn: genCRN(), ...form,
      status: "new", createdAt: new Date().toISOString(),
      history: [{ status:"new", comment:"Change request created.", at: new Date().toISOString() }],
    };
    const updated = [cr, ...changes];
    setChanges(updated); await save(updated);
    setForm({ title:"", description:"", priority:"medium", deadline:"", comments:"", link:"" });
    setView("dashboard");
    flash(`${cr.crn} created successfully!`, "#34d399");
  };

  const requestStatusChange = (id, newStatus) => {
    setStatusComment("");
    setStatusModal({ id, newStatus, ...S[newStatus] });
  };

  const confirmStatusChange = async () => {
    if (!statusModal) return;
    const { id, newStatus } = statusModal;
    const updated = changes.map(c => {
      if (c.id !== id) return c;
      return {
        ...c, status: newStatus,
        history: [...(c.history||[]), {
          status: newStatus,
          comment: statusComment.trim() || "Status updated.",
          at: new Date().toISOString()
        }]
      };
    });
    setChanges(updated); await save(updated);
    flash(`Status → ${S[newStatus].label}`, S[newStatus].color);
    setStatusModal(null); setStatusComment("");
  };

  const deleteChange = async (id) => {
    const updated = changes.filter(c => c.id !== id);
    setChanges(updated); await save(updated);
    setView("dashboard");
    flash("Change request deleted.", "#f87171");
  };

  const filtered = changes.filter(c => {
    if (filterStatus   !== "all" && c.status   !== filterStatus)   return false;
    if (filterPriority !== "all" && c.priority !== filterPriority) return false;
    return true;
  });

  const detailCR = changes.find(c => c.id === detailId);

  if (loading) return (
    <div style={{ minHeight:"100vh", background:"#07101e", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:FONT }}>
      <div style={{ color:"#38bdf8", fontSize:20, letterSpacing:2 }}>Loading cMac…</div>
    </div>
  );

  return (
    <div style={{ fontFamily:FONT, background:"#07101e", minHeight:"100vh", color:"#e2e8f0", position:"relative" }}>
      {/* BG layers */}
      <div style={{ position:"fixed", inset:0, zIndex:0, background:"radial-gradient(ellipse 80% 50% at 50% -10%, rgba(56,189,248,0.07) 0%, transparent 70%)", pointerEvents:"none" }} />
      <div style={{ position:"fixed", inset:0, zIndex:0, backgroundImage:"linear-gradient(rgba(56,189,248,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.025) 1px, transparent 1px)", backgroundSize:"48px 48px", pointerEvents:"none" }} />

      <div style={{ position:"relative", zIndex:1, maxWidth:1120, margin:"0 auto", padding:"0 24px 80px" }}>

        {/* HEADER */}
        <header style={{ padding:"26px 0 0", borderBottom:"1px solid rgba(56,189,248,0.12)", marginBottom:30 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:12, paddingBottom:20 }}>
            <div style={{ display:"flex", alignItems:"center", gap:14 }}>
              <div style={{ width:46, height:46, borderRadius:12, background:"linear-gradient(135deg,#0ea5e9,#7c3aed)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, boxShadow:"0 0 28px rgba(14,165,233,0.45)" }}>⚡</div>
              <div>
                <h1 style={{ margin:0, fontSize:"clamp(17px,2.5vw,24px)", fontWeight:700, letterSpacing:0.3, background:"linear-gradient(90deg,#38bdf8 0%,#818cf8 50%,#34d399 100%)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
                  cMac — Change Management Tool
                </h1>
                <div style={{ color:"rgba(148,163,184,0.5)", fontSize:12, letterSpacing:2, marginTop:3, textTransform:"uppercase" }}>Enterprise Change Control System</div>
              </div>
            </div>
            <div style={{ display:"flex", gap:10 }}>
              <Btn onClick={() => setShareModal(true)} variant="ghost">🔗 Share</Btn>
              <Btn onClick={() => setView("create")} variant="primary">+ New CR</Btn>
            </div>
          </div>
          <nav style={{ display:"flex", gap:2 }}>
            {[{k:"dashboard",l:"Dashboard"},{k:"create",l:"Create CR"}].map(n => (
              <button key={n.k} onClick={() => setView(n.k)} style={{
                background:"transparent", border:"none",
                borderBottom:`2px solid ${view===n.k?"#38bdf8":"transparent"}`,
                color: view===n.k?"#38bdf8":"rgba(148,163,184,0.5)",
                padding:"10px 18px", cursor:"pointer", fontFamily:FONT,
                fontSize:14, fontWeight:view===n.k?600:400, transition:"all 0.2s", marginBottom:-1
              }}>{n.l}</button>
            ))}
          </nav>
        </header>

        {/* DASHBOARD */}
        {view === "dashboard" && <>
          {/* Stats */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:14, marginBottom:28 }}>
            {[
              { l:"Total CRs",     v:changes.length,                                     c:"#38bdf8" },
              { l:"New",           v:changes.filter(c=>c.status==="new").length,          c:"#38bdf8" },
              { l:"In Progress",   v:changes.filter(c=>c.status==="in_progress").length,  c:"#a78bfa" },
              { l:"Released",      v:changes.filter(c=>c.status==="prod_release").length, c:"#34d399" },
              { l:"High Priority", v:changes.filter(c=>c.priority==="high").length,       c:"#f87171" },
            ].map(s => (
              <div key={s.l} style={{ background:`rgba(${hexToRgb(s.c)},0.06)`, border:`1px solid rgba(${hexToRgb(s.c)},0.15)`, borderRadius:10, padding:"18px 20px" }}>
                <div style={{ fontSize:28, fontWeight:700, color:s.c, lineHeight:1 }}>{s.v}</div>
                <div style={{ color:"rgba(148,163,184,0.5)", fontSize:12, marginTop:5 }}>{s.l}</div>
              </div>
            ))}
          </div>

          {/* Pipeline strip */}
          <div style={{ display:"flex", marginBottom:26, border:"1px solid rgba(255,255,255,0.06)", borderRadius:10, overflow:"hidden" }}>
            {STATUSES.map((s,i) => {
              const cnt = changes.filter(c => c.status===s.key).length;
              const active = filterStatus===s.key;
              return (
                <div key={s.key} onClick={() => setFilterStatus(active?"all":s.key)} style={{
                  flex:1, minWidth:90, padding:"12px 14px",
                  background: active ? `rgba(${hexToRgb(s.color)},0.1)` : "rgba(255,255,255,0.015)",
                  borderRight: i<STATUSES.length-1 ? "1px solid rgba(255,255,255,0.05)" : "none",
                  borderBottom: active ? `2px solid ${s.color}` : "2px solid transparent",
                  cursor:"pointer", transition:"all 0.2s"
                }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:4 }}>
                    <span style={{ color:s.color, fontSize:13 }}>{s.icon}</span>
                    <span style={{ color: cnt>0?s.color:"rgba(255,255,255,0.25)", fontSize:20, fontWeight:700 }}>{cnt}</span>
                  </div>
                  <div style={{ color:"rgba(255,255,255,0.35)", fontSize:11, lineHeight:1.3 }}>{s.label}</div>
                </div>
              );
            })}
          </div>

          {/* Filter bar */}
          <div style={{ display:"flex", gap:10, marginBottom:20, alignItems:"center", flexWrap:"wrap" }}>
            <span style={{ color:"rgba(148,163,184,0.4)", fontSize:12, letterSpacing:1.5 }}>FILTER</span>
            <GlassSelect value={filterStatus} onChange={setFilterStatus} options={[{key:"all",label:"All Statuses"},...STATUSES.map(s=>({key:s.key,label:s.label}))]} />
            <GlassSelect value={filterPriority} onChange={setFilterPriority} options={[{key:"all",label:"All Priorities"},...PRIORITIES.map(p=>({key:p.key,label:p.label}))]} />
            <span style={{ color:"rgba(148,163,184,0.3)", fontSize:12 }}>{filtered.length} item{filtered.length!==1?"s":""}</span>
          </div>

          {/* List */}
          {filtered.length === 0
            ? <div style={{ textAlign:"center", padding:"72px 20px" }}>
                <div style={{ fontSize:48, marginBottom:16, opacity:0.3 }}>📋</div>
                <div style={{ color:"rgba(148,163,184,0.4)", fontSize:16, fontWeight:600 }}>No change requests found</div>
                <div style={{ color:"rgba(148,163,184,0.25)", fontSize:13, marginTop:6 }}>Create your first CR using the button above</div>
              </div>
            : <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {filtered.map(cr => (
                  <CRRow key={cr.id} cr={cr}
                    onView={() => { setDetailId(cr.id); setView("detail"); }}
                    onStatusChange={requestStatusChange}
                  />
                ))}
              </div>
          }
        </>}

        {/* CREATE */}
        {view === "create" && (
          <div style={{ maxWidth:680, margin:"0 auto" }}>
            <div style={{ background:"rgba(15,23,42,0.7)", backdropFilter:"blur(20px)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:14, padding:"36px 40px" }}>
              <h2 style={{ margin:"0 0 6px", fontSize:20, fontWeight:700, color:"#f1f5f9" }}>New Change Request</h2>
              <p style={{ margin:"0 0 28px", color:"rgba(148,163,184,0.5)", fontSize:13 }}>A unique CR number will be assigned automatically on submission.</p>

              <FL label="Title *"><GI value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} placeholder="Brief description of the change…" /></FL>
              <FL label="Description"><GT value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} placeholder="Detailed context, scope, impact…" rows={3} /></FL>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
                <FL label="Priority">
                  <div style={{ display:"flex", gap:8 }}>
                    {PRIORITIES.map(p => (
                      <button key={p.key} onClick={() => setForm(f=>({...f,priority:p.key}))} style={{
                        background: form.priority===p.key ? p.bg : "rgba(255,255,255,0.03)",
                        border:`1px solid ${form.priority===p.key ? p.color : "rgba(255,255,255,0.1)"}`,
                        color: form.priority===p.key ? p.color : "rgba(255,255,255,0.38)",
                        padding:"7px 14px", borderRadius:7, cursor:"pointer", fontFamily:FONT,
                        fontSize:13, fontWeight:form.priority===p.key?600:400, transition:"all 0.2s",
                        boxShadow: form.priority===p.key?`0 0 12px rgba(${hexToRgb(p.color)},0.3)`:"none"
                      }}>{p.label}</button>
                    ))}
                  </div>
                </FL>
                <FL label="Deadline"><GI type="date" value={form.deadline} onChange={e=>setForm(f=>({...f,deadline:e.target.value}))} /></FL>
              </div>
              <FL label="Reference Link"><GI value={form.link} onChange={e=>setForm(f=>({...f,link:e.target.value}))} placeholder="https://jira.example.com/…" /></FL>
              <FL label="Initial Notes / Comments"><GT value={form.comments} onChange={e=>setForm(f=>({...f,comments:e.target.value}))} placeholder="Dependencies, context, risks…" rows={3} /></FL>
              <div style={{ display:"flex", gap:12, marginTop:8 }}>
                <Btn onClick={handleCreate} variant="primary">✓ Submit Change Request</Btn>
                <Btn onClick={() => setView("dashboard")} variant="danger">✕ Cancel</Btn>
              </div>
            </div>
          </div>
        )}

        {/* DETAIL */}
        {view === "detail" && detailCR && (
          <div style={{ maxWidth:780, margin:"0 auto" }}>
            <button onClick={() => setView("dashboard")} style={{ background:"transparent", border:"none", color:"rgba(56,189,248,0.65)", cursor:"pointer", fontFamily:FONT, fontSize:14, marginBottom:20, padding:0 }}>← Back to Dashboard</button>
            <div style={{ background:"rgba(15,23,42,0.7)", backdropFilter:"blur(20px)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:14, padding:"36px 40px" }}>
              {/* Header */}
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:12, marginBottom:28, paddingBottom:20, borderBottom:"1px solid rgba(255,255,255,0.07)" }}>
                <div>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8, flexWrap:"wrap" }}>
                    <span style={{ color:"#38bdf8", fontSize:12, letterSpacing:2, fontWeight:700 }}>{detailCR.crn}</span>
                    <StatusPill s={S[detailCR.status]} />
                    <PriorityPill p={P[detailCR.priority]} />
                  </div>
                  <h2 style={{ margin:0, fontSize:22, fontWeight:700, color:"#f1f5f9" }}>{detailCR.title}</h2>
                </div>
                <Btn onClick={() => deleteChange(detailCR.id)} variant="danger">🗑 Delete</Btn>
              </div>

              {detailCR.description && <DR l="Description" v={detailCR.description} />}
              {detailCR.deadline    && <DR l="Deadline"    v={new Date(detailCR.deadline).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})} />}
              {detailCR.link        && <DR l="Reference"   v={<a href={detailCR.link} target="_blank" rel="noopener noreferrer" style={{color:"#38bdf8",textDecoration:"none",wordBreak:"break-all"}}>{detailCR.link}</a>} />}
              {detailCR.comments    && <DR l="Initial Notes" v={detailCR.comments} />}
              <DR l="Created" v={new Date(detailCR.createdAt).toLocaleString()} />

              {/* Status Picker */}
              <div style={{ marginTop:28 }}>
                <div style={{ color:"rgba(148,163,184,0.45)", fontSize:12, letterSpacing:1.5, textTransform:"uppercase", fontWeight:600, marginBottom:12 }}>Change Status</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                  {STATUSES.map(st => {
                    const active = detailCR.status===st.key;
                    return (
                      <button key={st.key} onClick={() => !active && requestStatusChange(detailCR.id, st.key)} style={{
                        background: active ? `rgba(${hexToRgb(st.color)},0.15)` : "rgba(255,255,255,0.03)",
                        border:`1px solid ${active ? st.color : "rgba(255,255,255,0.1)"}`,
                        color: active ? st.color : "rgba(255,255,255,0.38)",
                        padding:"7px 16px", borderRadius:7, cursor:active?"default":"pointer",
                        fontFamily:FONT, fontSize:13, transition:"all 0.2s",
                        boxShadow: active ? `0 0 14px ${st.glow}` : "none",
                        display:"flex", alignItems:"center", gap:6
                      }}>
                        {st.icon} {st.label}
                        {active && <span style={{ fontSize:10, opacity:0.55 }}>• current</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Activity Log */}
              <div style={{ marginTop:32 }}>
                <div style={{ color:"rgba(148,163,184,0.45)", fontSize:12, letterSpacing:1.5, textTransform:"uppercase", fontWeight:600, marginBottom:14 }}>Activity Log</div>
                <div style={{ borderLeft:"2px solid rgba(56,189,248,0.15)", paddingLeft:20, display:"flex", flexDirection:"column", gap:16 }}>
                  {[...(detailCR.history||[])].reverse().map((h,i) => (
                    <div key={i} style={{ position:"relative" }}>
                      <div style={{ position:"absolute", left:-26, top:6, width:10, height:10, borderRadius:"50%", background:S[h.status]?.color||"#64748b", boxShadow:`0 0 8px ${S[h.status]?.glow||"transparent"}` }} />
                      <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                        <span style={{ color:S[h.status]?.color||"#94a3b8", fontSize:13, fontWeight:600 }}>{S[h.status]?.icon} {S[h.status]?.label||h.status}</span>
                        <span style={{ color:"rgba(148,163,184,0.4)", fontSize:11 }}>{new Date(h.at).toLocaleString()}</span>
                      </div>
                      {h.comment && (
                        <div style={{ marginTop:6, background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:7, padding:"8px 14px", color:"rgba(226,232,240,0.65)", fontSize:13, lineHeight:1.6 }}>
                          {h.comment}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* STATUS CHANGE MODAL */}
      {statusModal && (
        <div onClick={() => setStatusModal(null)} style={{ position:"fixed", inset:0, zIndex:200, background:"rgba(0,0,0,0.78)", backdropFilter:"blur(6px)", display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
          <div onClick={e=>e.stopPropagation()} style={{
            maxWidth:480, width:"100%", background:"rgba(10,17,32,0.97)",
            backdropFilter:"blur(20px)",
            border:`1px solid rgba(${hexToRgb(statusModal.color)},0.35)`,
            borderRadius:14, padding:"32px 36px",
            boxShadow:`0 0 60px ${statusModal.glow}, 0 25px 50px rgba(0,0,0,0.6)`
          }}>
            {/* Modal header */}
            <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:10 }}>
              <div style={{ width:42, height:42, borderRadius:10, background:`rgba(${hexToRgb(statusModal.color)},0.15)`, border:`1px solid rgba(${hexToRgb(statusModal.color)},0.35)`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, color:statusModal.color, boxShadow:`0 0 20px ${statusModal.glow}` }}>
                {statusModal.icon}
              </div>
              <div>
                <div style={{ fontSize:11, color:"rgba(148,163,184,0.45)", letterSpacing:1.5, textTransform:"uppercase" }}>Confirming Status Change</div>
                <div style={{ fontSize:19, fontWeight:700, color:statusModal.color }}>→ {statusModal.label}</div>
              </div>
            </div>
            <p style={{ color:"rgba(148,163,184,0.6)", fontSize:14, lineHeight:1.7, margin:"14px 0 18px" }}>
              Add a comment explaining this status change. It will be permanently recorded in the activity log for audit purposes.
            </p>
            <GT
              value={statusComment}
              onChange={e => setStatusComment(e.target.value)}
              placeholder={`e.g. "${statusModal.label === "In Progress" ? "Development started, assigned to team." : statusModal.label === "Dev Completed" ? "Code reviewed and merged to main branch." : statusModal.label === "Test Ongoing" ? "QA team has begun regression testing." : statusModal.label === "Test Completed" ? "All test cases passed, sign-off received." : statusModal.label === "Production Release" ? "Deployed to production at 02:00 UTC." : "Status updated."}"`}
              rows={4}
              accentColor={statusModal.color}
              autoFocus
            />
            <div style={{ display:"flex", gap:10, marginTop:20 }}>
              <button onClick={confirmStatusChange} style={{
                flex:1, background:`rgba(${hexToRgb(statusModal.color)},0.15)`,
                border:`1px solid ${statusModal.color}`,
                color:statusModal.color, padding:"12px 0", borderRadius:8,
                cursor:"pointer", fontFamily:FONT, fontSize:15, fontWeight:700,
                boxShadow:`0 0 20px ${statusModal.glow}`, transition:"all 0.2s", letterSpacing:0.3
              }}>✓ Confirm Change</button>
              <button onClick={() => setStatusModal(null)} style={{
                background:"rgba(248,113,113,0.08)", border:"1px solid rgba(248,113,113,0.3)",
                color:"rgba(248,113,113,0.8)", padding:"12px 20px", borderRadius:8,
                cursor:"pointer", fontFamily:FONT, fontSize:14, transition:"all 0.2s"
              }}>✕ Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* SHARE MODAL */}
      {shareModal && (
        <div onClick={() => setShareModal(false)} style={{ position:"fixed", inset:0, zIndex:200, background:"rgba(0,0,0,0.78)", backdropFilter:"blur(6px)", display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
          <div onClick={e=>e.stopPropagation()} style={{ maxWidth:480, width:"100%", background:"rgba(10,17,32,0.97)", backdropFilter:"blur(20px)", border:"1px solid rgba(56,189,248,0.25)", borderRadius:14, padding:"32px 36px", boxShadow:"0 0 60px rgba(56,189,248,0.15), 0 25px 50px rgba(0,0,0,0.6)" }}>
            <h3 style={{ margin:"0 0 8px", color:"#38bdf8", fontSize:19, fontWeight:700 }}>Share cMac Board</h3>
            <p style={{ color:"rgba(148,163,184,0.55)", fontSize:13, lineHeight:1.7, margin:"0 0 20px" }}>
              All data is stored in shared persistent storage. Anyone with this link can view and manage the same change requests in real time.
            </p>
            <div style={{ background:"rgba(56,189,248,0.05)", border:"1px solid rgba(56,189,248,0.2)", borderRadius:8, padding:"12px 16px", color:"#38bdf8", fontSize:12, wordBreak:"break-all", lineHeight:1.6, marginBottom:18 }}>
              {window.location.href}
            </div>
            <div style={{ display:"flex", gap:10 }}>
              <Btn onClick={() => { navigator.clipboard.writeText(window.location.href); flash("Link copied!","#34d399"); setShareModal(false); }} variant="primary">📋 Copy Link</Btn>
              <Btn onClick={() => setShareModal(false)} variant="danger">✕ Close</Btn>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div style={{ position:"fixed", bottom:30, left:"50%", transform:"translateX(-50%)", background:"rgba(7,16,30,0.95)", border:`1px solid ${toast.color}`, color:toast.color, padding:"11px 26px", borderRadius:9, fontFamily:FONT, fontSize:14, boxShadow:`0 0 30px ${toast.color}40, 0 8px 32px rgba(0,0,0,0.5)`, zIndex:300, animation:"fadeup 0.3s ease", backdropFilter:"blur(12px)", whiteSpace:"nowrap" }}>{toast.msg}</div>
      )}

      <style>{`
        @keyframes fadeup { from{opacity:0;transform:translateX(-50%) translateY(8px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
        input[type="date"]::-webkit-calendar-picker-indicator { filter:invert(0.6) sepia(1) hue-rotate(170deg) saturate(2); cursor:pointer; }
        ::-webkit-scrollbar{width:5px;height:5px}
        ::-webkit-scrollbar-track{background:rgba(255,255,255,0.02)}
        ::-webkit-scrollbar-thumb{background:rgba(56,189,248,0.25);border-radius:4px}
        *{box-sizing:border-box}
      `}</style>
    </div>
  );
}

/* ── CRRow ── */
function CRRow({ cr, onView, onStatusChange }) {
  const s = S[cr.status], p = P[cr.priority];
  const idx = STATUSES.findIndex(x => x.key===cr.status);
  const nextS = idx < STATUSES.length-1 ? STATUSES[idx+1] : null;
  const prevS = idx > 0 ? STATUSES[idx-1] : null;
  const [hov, setHov] = useState(false);
  return (
    <div onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)} style={{
      background: hov?"rgba(255,255,255,0.035)":"rgba(255,255,255,0.02)",
      border:`1px solid ${hov?"rgba(255,255,255,0.1)":"rgba(255,255,255,0.055)"}`,
      borderLeft:`3px solid ${s.color}`, borderRadius:10, padding:"14px 18px",
      display:"flex", alignItems:"center", gap:14, flexWrap:"wrap",
      transition:"all 0.2s", boxShadow:hov?`0 4px 24px rgba(0,0,0,0.3)`:"none"
    }}>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:5 }}>
          <span style={{ color:"#38bdf8", fontSize:12, letterSpacing:1.5, fontWeight:700 }}>{cr.crn}</span>
          <StatusPill s={s} small />
          <PriorityPill p={p} small />
          {cr.deadline && <span style={{ color:"rgba(148,163,184,0.45)", fontSize:12 }}>📅 {new Date(cr.deadline).toLocaleDateString()}</span>}
          {cr.link && <a href={cr.link} target="_blank" rel="noopener noreferrer" onClick={e=>e.stopPropagation()} style={{ color:"rgba(56,189,248,0.55)", fontSize:12, textDecoration:"none" }}>🔗 Ref</a>}
        </div>
        <div style={{ color:"#f1f5f9", fontSize:15, fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{cr.title}</div>
        {cr.description && <div style={{ color:"rgba(148,163,184,0.45)", fontSize:13, marginTop:2, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{cr.description}</div>}
      </div>
      <div style={{ display:"flex", gap:6, flexShrink:0 }}>
        <MiniBtn disabled={!prevS} color={prevS?.color||"#64748b"} onClick={() => prevS && onStatusChange(cr.id, prevS.key)} title={prevS?`← ${prevS.label}`:""}>←</MiniBtn>
        <MiniBtn disabled={!nextS} color={nextS?.color||"#64748b"} onClick={() => nextS && onStatusChange(cr.id, nextS.key)} title={nextS?`→ ${nextS.label}`:""}>→</MiniBtn>
        <MiniBtn color="#38bdf8" onClick={onView} title="View details">⊙</MiniBtn>
      </div>
    </div>
  );
}

/* ── Small atoms ── */
function StatusPill({ s, small }) {
  return <span style={{ background:`rgba(${hexToRgb(s.color)},0.1)`, border:`1px solid rgba(${hexToRgb(s.color)},0.3)`, color:s.color, padding:small?"2px 9px":"3px 11px", borderRadius:20, fontSize:small?11:12, fontWeight:600, display:"inline-flex", alignItems:"center", gap:5 }}>{s.icon} {s.label}</span>;
}
function PriorityPill({ p, small }) {
  return <span style={{ background:p.bg, border:`1px solid rgba(${hexToRgb(p.color)},0.3)`, color:p.color, padding:small?"2px 9px":"3px 11px", borderRadius:20, fontSize:small?11:12, fontWeight:600 }}>● {p.label}</span>;
}
function Btn({ children, onClick, variant="primary" }) {
  const v = { primary:{bg:"rgba(56,189,248,0.12)",border:"1px solid #38bdf8",color:"#38bdf8",shadow:"0 0 16px rgba(56,189,248,0.25)"}, ghost:{bg:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.12)",color:"rgba(255,255,255,0.7)",shadow:"none"}, danger:{bg:"rgba(248,113,113,0.08)",border:"1px solid rgba(248,113,113,0.4)",color:"rgba(248,113,113,0.85)",shadow:"none"} }[variant];
  return <button onClick={onClick} style={{ background:v.bg, border:v.border, color:v.color, padding:"9px 20px", borderRadius:8, cursor:"pointer", fontFamily:FONT, fontSize:14, fontWeight:600, letterSpacing:0.3, boxShadow:v.shadow, transition:"all 0.2s" }}>{children}</button>;
}
function MiniBtn({ children, onClick, color, disabled, title }) {
  return <button onClick={disabled?undefined:onClick} title={title} style={{ width:32, height:32, background:disabled?"transparent":`rgba(${hexToRgb(color)},0.1)`, border:`1px solid ${disabled?"rgba(255,255,255,0.07)":color+"44"}`, color:disabled?"rgba(255,255,255,0.15)":color, borderRadius:7, cursor:disabled?"default":"pointer", fontFamily:FONT, fontSize:15, display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.15s", flexShrink:0 }}>{children}</button>;
}
function GlassSelect({ value, onChange, options }) {
  return <select value={value} onChange={e=>onChange(e.target.value)} style={{ background:"rgba(15,23,42,0.8)", border:"1px solid rgba(255,255,255,0.1)", color:"rgba(226,232,240,0.8)", padding:"6px 12px", borderRadius:7, fontFamily:FONT, fontSize:13, outline:"none", cursor:"pointer", colorScheme:"dark" }}>{options.map(o=><option key={o.key} value={o.key}>{o.label}</option>)}</select>;
}
function FL({ label, children }) {
  return <div style={{ marginBottom:22 }}><label style={{ display:"block", color:"rgba(148,163,184,0.65)", fontSize:13, fontWeight:600, marginBottom:8 }}>{label}</label>{children}</div>;
}
function DR({ l, v }) {
  return <div style={{ marginBottom:18 }}><div style={{ color:"rgba(148,163,184,0.45)", fontSize:12, letterSpacing:0.8, marginBottom:4 }}>{l}</div><div style={{ color:"rgba(226,232,240,0.85)", fontSize:14, lineHeight:1.6 }}>{v}</div></div>;
}
function GI({ accentColor="#38bdf8", ...props }) {
  const [foc,setFoc]=useState(false);
  return <input {...props} onFocus={e=>{setFoc(true);props.onFocus?.(e)}} onBlur={e=>{setFoc(false);props.onBlur?.(e)}} style={{ width:"100%", background:"rgba(0,0,0,0.3)", border:`1px solid ${foc?accentColor:"rgba(255,255,255,0.1)"}`, borderRadius:8, padding:"10px 14px", color:"#e2e8f0", fontFamily:FONT, fontSize:14, outline:"none", colorScheme:"dark", transition:"border 0.2s, box-shadow 0.2s", boxShadow:foc?`0 0 0 3px rgba(${hexToRgb(accentColor)},0.12)`:"none" }} />;
}
function GT({ accentColor="#38bdf8", rows=3, autoFocus, ...props }) {
  const [foc,setFoc]=useState(false);
  const ref=useRef();
  useEffect(()=>{ if(autoFocus) setTimeout(()=>ref.current?.focus(),50); },[autoFocus]);
  return <textarea {...props} ref={ref} rows={rows} onFocus={e=>{setFoc(true);props.onFocus?.(e)}} onBlur={e=>{setFoc(false);props.onBlur?.(e)}} style={{ width:"100%", background:"rgba(0,0,0,0.3)", border:`1px solid ${foc?accentColor:"rgba(255,255,255,0.1)"}`, borderRadius:8, padding:"10px 14px", color:"#e2e8f0", fontFamily:FONT, fontSize:14, outline:"none", resize:"vertical", transition:"border 0.2s, box-shadow 0.2s", boxShadow:foc?`0 0 0 3px rgba(${hexToRgb(accentColor)},0.12)`:"none", lineHeight:1.6 }} />;
}
