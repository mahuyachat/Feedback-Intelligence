/* Feedback Intelligence — Survey Templates admin page.
   Survey templates are reusable presets separated from campaigns, so multiple
   campaigns can share the same question set, display style, and delivery rules.
   (Internal field names like `surveyDesignId` are kept for backward compatibility.) */

const SEED_DESIGNS = [
  { id: "csat-quick", name: "Post Interaction CSAT Survey", description: "Captures customer satisfaction immediately after each interaction to track quality and identify coaching opportunities.", channel: "Digital", surveyType: "CSAT (1–5 star)", displayStyle: "Quick Reply", listPickerLabel: "", aiQuestions: true, maxQuestions: 2, freeText: "Conditional", welcomeMode: "with-optout", welcomeMessage: "We'd love to hear about your experience today. We have just a few quick questions, just two minutes of your time.", buttonToStart: "Get started", buttonToOptOut: "Not today", defaultScaleQuestion: "On a scale of 1 to 5, how would you rate your experience today?", defaultCommentQuestion: "What could we have done better?", expiryMinutes: 2880, realtimeAlerts: true, usedBy: 3, updated: "", owner: "Maria Cohen", isDefault: true },
];

function designById(id) {
  return SEED_DESIGNS.find(d => d.id === id) || SEED_DESIGNS[0];
}

function DesignRowActions({ design, onEdit, onDelete, deleteDisabled }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!open) return;
    function onDocClick(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);
  return (
    <div ref={ref} style={{ position: "relative", display: "inline-flex" }} onClick={e => e.stopPropagation()}>
      <button className="kebab" onClick={() => setOpen(o => !o)} title="Actions">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="none">
          <circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>
        </svg>
      </button>
      {open && (
        <div className="row-action-menu">
          <button className="row-action-item" onClick={() => { onEdit(design); setOpen(false); }}>
            <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
            </svg>
            Edit
          </button>
          <div className="row-action-divider"/>
          <button className="row-action-item danger" disabled={deleteDisabled}
            style={deleteDisabled ? { opacity: 0.4, cursor: "not-allowed", pointerEvents: "none" } : {}}
            onClick={() => { if (!deleteDisabled) { onDelete(design.id); setOpen(false); } }}>
            <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>
            </svg>
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

function SurveyTemplateDetail({ design: initial, onBack, onEdit }) {
  const d = initial;
  const linkedCampaigns = (window.CAMPAIGNS || []).filter(c => c.surveyDesignId === d.id && c.status !== "draft" && c.status !== "inactive");

  const welcomeLabel = { "with-optout": "Invitation with Opt Out", "without-optout": "Invitation without Opt Out", "none": "None" };

  return (
    <div className="pane" style={{ overflow: "hidden" }}>
      {/* Breadcrumb */}
      <div className="crumbs">
        <a href="#" onClick={e => { e.preventDefault(); onBack(); }}>Survey Templates</a>
        <span className="sep">/</span>
        <span className="last">{d.name}</span>
      </div>

      {/* Page header */}
      <div className="pane-head" style={{ paddingTop: 6 }}>
        <h1 style={{ flex: 1, margin: 0 }}>{d.name}</h1>
      </div>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>

        {/* Meta row */}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)", padding: "var(--space-6) var(--space-8)" }}>
          <div style={{ flex: 1, fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: 400, lineHeight: "20px", color: "var(--color-fg-secondary)" }}>
            <strong style={{ color: "var(--color-fg-default)", fontWeight: 500 }}>Owner:</strong> {d.owner}
            <span style={{ margin: "0 var(--space-2)" }}>•</span>
            <strong style={{ color: "var(--color-fg-default)", fontWeight: 500 }}>Last Updated:</strong> {d.updated}
          </div>
        </div>

        {/* Detail layout */}
        <div style={{ flex: 1, padding: "0 var(--space-8) var(--space-8)" }}>
          <div className="cfg-group-stack">

              {/* 1 — Identity */}
              <TemplateConfigGroup title="Identity" num={1}>
                <DefRow label="Template Name">{d.name}</DefRow>
                <DefRow label="Description">{d.description || <span style={{ color: "var(--color-fg-secondary)", fontStyle: "italic" }}>Not set</span>}</DefRow>
              </TemplateConfigGroup>

              {/* 2 — Survey Content */}
              <TemplateConfigGroup title="Survey Content" num={2}>

                {/* Channel */}
                <div style={{ marginBottom: "var(--space-5)" }}>
                  <div style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "var(--space-1)" }}>Channel</div>
                  <DefRow label="Survey Channel">{d.channel || "Digital"}</DefRow>
                </div>

                {/* Welcome Message */}
                <div style={{ borderTop: "1px solid var(--color-border-subtle)", paddingTop: "var(--space-5)", marginBottom: "var(--space-5)" }}>
                  <div style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "var(--space-1)" }}>Welcome Message</div>
                  <DefRow label="Message Mode">{welcomeLabel[d.welcomeMode] || d.welcomeMode}</DefRow>
                  {d.welcomeMode !== "none" && d.welcomeMessage && (
                    <DefRow label="Invitation Text">{d.welcomeMessage}</DefRow>
                  )}
                  {d.welcomeMode !== "none" && (
                    <>
                      <DefRow label="Start Button Label">{d.buttonToStart}</DefRow>
                      {d.welcomeMode === "with-optout" && <DefRow label="Opt-out Button Label">{d.buttonToOptOut}</DefRow>}
                    </>
                  )}
                </div>

                {/* Rating Format */}
                <div style={{ borderTop: "1px solid var(--color-border-subtle)", paddingTop: "var(--space-5)", marginBottom: "var(--space-5)" }}>
                  <div style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "var(--space-1)" }}>Rating Format</div>
                  <DefRow label="Display Style">{d.displayStyle}</DefRow>
                  {d.listPickerLabel && <DefRow label="List Picker Label">{d.listPickerLabel}</DefRow>}
                </div>


              </TemplateConfigGroup>

              {/* 3 — Linked Campaigns */}
              <TemplateConfigGroup title="Linked Campaigns" num={3}>
                {d.isDefault ? (
                  <div style={{
                    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                    padding: "var(--space-10) var(--space-8)", textAlign: "center",
                    background: "var(--lyra-slate-50)", borderRadius: "var(--radius-md)",
                    border: "1px dashed var(--color-border-soft)"
                  }}>
                    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="var(--lyra-slate-400)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 12 }}>
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                    </svg>
                    <p style={{ font: "500 14px/20px var(--font-sans)", color: "var(--color-fg-default)", margin: "0 0 6px" }}>
                      No campaigns linked yet
                    </p>
                    <p style={{ font: "400 13px/18px var(--font-sans)", color: "var(--color-fg-secondary)", margin: 0, maxWidth: 400 }}>
                      Save this template first, then go to a Campaign and select this template to link it. Linked campaigns will appear here automatically.
                    </p>
                  </div>
                ) : linkedCampaigns.length === 0 ? (
                  <div style={{ padding: "var(--space-3) 0", font: "400 14px/20px var(--font-sans)", color: "var(--color-fg-secondary)", fontStyle: "italic" }}>
                    No campaigns are linked to this template.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", border: "1px solid var(--color-border-subtle)", borderRadius: "var(--radius-md)", overflow: "hidden", marginTop: "var(--space-2)" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 140px", padding: "var(--space-2) var(--space-4)", background: "var(--lyra-slate-50)", borderBottom: "1px solid var(--color-border-subtle)" }}>
                      {["Campaign", "Status"].map(h => (
                        <span key={h} style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</span>
                      ))}
                    </div>
                    {linkedCampaigns.map((c, i) => (
                      <div key={c.id} style={{ display: "grid", gridTemplateColumns: "1fr 140px", alignItems: "center", padding: "var(--space-3) var(--space-4)", borderBottom: i < linkedCampaigns.length - 1 ? "1px solid var(--color-border-subtle)" : "none", background: "var(--lyra-white)" }}>
                        <div>
                          <div style={{ font: "500 14px/20px var(--font-sans)", color: "var(--color-fg-default)" }}>{c.name}</div>
                          <div style={{ marginTop: 3 }}><window.CampaignStateInline status={c.status} hasWorkingCopy={c.hasWorkingCopy}/></div>
                        </div>
                        <div><window.StatusPill s={c.status}/></div>
                      </div>
                    ))}
                  </div>
                )}
              </TemplateConfigGroup>

          </div>
        </div>

      </div>{/* /scrollable body */}

      {/* Footer */}
      <div className="wz-footer">
        <button className="btn" onClick={onBack}>← Back</button>
      </div>
    </div>
  );
}

/* Collapsible accordion group for template detail — mirrors ConfigGroup */
function TemplateConfigGroup({ title, num, children, defaultOpen = true }) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <section className={`cfg-group${open ? "" : " cfg-group--closed"}`}>
      <header className="cfg-group-head" onClick={() => setOpen(!open)}>
        <span className="cfg-group-num">{num}</span>
        <span className="cfg-group-title">{title}</span>
        <svg className="cfg-group-chev" viewBox="0 0 16 16">
          <path d="M3.5 6 8 10.5 12.5 6" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </header>
      {open && <div className="cfg-group-body">{children}</div>}
    </section>
  );
}

function SurveyDesignsGrid({ onCreate, onOpen, onEdit, newDesigns = [] }) {
  const [search, setSearch] = React.useState("");
  const [deletedIds, setDeletedIds] = React.useState([]);
  const [sortKey, setSortKey] = React.useState("updated");
  const [sortDir, setSortDir] = React.useState("desc");
  const [channelTab, setChannelTab] = React.useState("Digital");

  function toggleSort(key) {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  }

  const SortIcon = ({ k }) => {
    const active = sortKey === k;
    return (
      <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
        style={{ marginLeft: 4, verticalAlign: "-1px", opacity: active ? 1 : 0.3, color: active ? "var(--color-fg-action)" : "currentColor", flexShrink: 0 }}>
        {(!active || sortDir === "asc")  && <polyline points="4 10 8 6 12 10" style={{ opacity: active && sortDir === "asc" ? 1 : 0.4 }}/>}
        {(!active || sortDir === "desc") && <polyline points="4 6 8 10 12 6"  style={{ opacity: active && sortDir === "desc" ? 1 : 0.4 }}/>}
      </svg>
    );
  };

  const allDesigns = [...newDesigns, ...SEED_DESIGNS];
  const rows = allDesigns.filter(d => {
    if (deletedIds.includes(d.id)) return false;
    if (d.channel !== channelTab) return false;
    if (search && !d.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }).sort((a, b) => {
    const av = a.updated ?? ""; const bv = b.updated ?? "";
    if (av < bv) return sortDir === "asc" ? -1 : 1;
    if (av > bv) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  const TABS = ["Digital", "IVR"];

  return (
    <div className="pane">
      <div className="pane-head">
        <h1>Survey Templates</h1>
        <div className="head-actions">
          <button className="btn primary" onClick={() => onCreate(channelTab)}>
            <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New {channelTab} Template
          </button>
        </div>
      </div>

      {/* Channel tabs */}
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid rgba(0,0,0,0.08)", padding: "0 24px", marginBottom: 0 }}>
        {TABS.map(tab => {
          const count = allDesigns.filter(d => !deletedIds.includes(d.id) && d.channel === tab).length;
          const active = channelTab === tab;
          return (
            <button key={tab} onClick={() => { setChannelTab(tab); setSearch(""); }}
              style={{ padding: "12px 20px", border: "none", background: "none", cursor: "pointer", font: "500 14px/20px var(--font-sans)", color: active ? "var(--color-fg-action)" : "var(--color-fg-secondary)", borderBottom: active ? "2px solid var(--color-border-active)" : "2px solid transparent", marginBottom: -1, display: "flex", alignItems: "center", gap: 6, transition: "color 0.15s" }}>
              {tab === "Digital" ? (
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="1" y="3" width="14" height="9" rx="1.5"/><path d="M5 14h6M8 12v2"/></svg>
              ) : (
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M5.2 2.6A6 6 0 0 1 14 8a6 6 0 0 1-2.1 4.6M3 5a5 5 0 0 0 0 6M6.5 6.2a2.5 2.5 0 0 1 0 3.6M9.5 4a6 6 0 0 1 0 8"/></svg>
              )}
              {tab}
              <span style={{ font: "500 11px/16px var(--font-sans)", background: active ? "var(--color-bg-active-subtle)" : "rgba(0,0,0,0.05)", color: active ? "var(--color-fg-action)" : "var(--color-fg-secondary)", padding: "1px 7px", borderRadius: 999 }}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Search bar */}
      <div className="toolbar" style={{ paddingTop: 14 }}>
        <div className="search">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input placeholder={`Search ${channelTab} templates`}
            value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        {search && <button className="clear-link" onClick={() => setSearch("")}>Clear</button>}
      </div>

      <div className="table-wrap">
        <div className="info-banner">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9"/>
            <path d="M12 16v-4M12 8h.01"/>
          </svg>
          <span>Reusable templates that define a survey's questions, display style, and delivery rules. Map one template to many campaigns — change the template once and every linked campaign picks it up.</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Survey template</th>
              <th>Channels</th>
              <th style={{ cursor: "pointer", userSelect: "none" }} onClick={() => toggleSort("updated")}>
                <span style={{ display: "inline-flex", alignItems: "center" }}>Last updated<SortIcon k="updated"/></span>
              </th>
              <th style={{ width: 52 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(d => (
              <tr key={d.id} className={d.isNew ? "new-campaign-row" : ""}>
                <td style={{ maxWidth: 360 }}>
                  <a className="agent-link" href="#" onClick={e => { e.preventDefault(); onOpen(d); }}>
                    {d.name}
                  </a>
                  {/* Lyra Body SM secondary text — Inter Regular 12/16 letter-spacing 0.01rem */}
                  <div style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 12, fontWeight: 400, lineHeight: "16px", letterSpacing: "0.01rem",
                    color: "var(--color-fg-secondary)",
                    marginTop: 4, whiteSpace: "normal", maxWidth: 340,
                  }}>
                    {d.description}
                  </div>
                </td>
                <td>
                  <span style={{ font: "400 14px/20px var(--font-sans)", color: "var(--color-fg-default)" }}>
                    {d.channel || "Digital"}
                  </span>
                </td>
                <td>
                  <div>{d.updated || <span style={{ color: "var(--color-fg-secondary)" }}>—</span>}</div>
                  {d.updated && <div style={{ font: "400 12px/16px var(--font-sans)", color: "var(--color-fg-secondary)", marginTop: 4 }}>by {d.owner}</div>}
                </td>
                <td style={{ textAlign: "center" }}>
                  <DesignRowActions
                    design={d}
                    onEdit={(design) => onEdit(design)}
                    onDelete={(id) => setDeletedIds(prev => [...prev, id])}
                    deleteDisabled={!!d.isDefault}
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: "var(--space-6)", textAlign: "center", color: "var(--lyra-slate-400)", font: "400 14px/20px Inter" }}>
                  No templates match the current filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const QUESTION_BANK = [
  { id: "q1",  text: "How do you rate your overall chat experience with us today?",                                                           type: "scale"  },
  { id: "q2",  text: "How satisfied were you with the level of effort required to resolve your question or issue?",                          type: "scale"  },
  { id: "q3",  text: "Did we fully resolve the reason(s) you got in touch with us?",                                                         type: "yesno"  },
  { id: "q4",  text: "What do you think about the speed of the responses you received?",                                                     type: "text"   },
  { id: "q5",  text: "How many times before have you contacted NICE CXone about this query?",                                                type: "select", options: ["None", "1", "2", "3", ">3"], fallbackText: "How many times before have you contacted NICE CXone about this query? Please reply by typing 1 for none, 2 for once, 3 for twice, 4 for thrice or 5 for more than thrice." },
  { id: "q6",  text: "Did you get in touch with us in any other way before using live chat?",                                                type: "yesno"  },
  { id: "q7",  text: "How else did you contact NICE CXone with your query?",                                                                 type: "select", options: ["Live Chat", "Telephone", "Whats App", "Social Media", "More than one of these"], fallbackText: "How else did you contact NICE CXone with your query? Please reply by typing 1 for Live Chat, 2 for Telephone, 3 for Whats App, 4 for Social Media or 5 for More than one of these." },
  { id: "q8",  text: "What are the key pieces of feedback you'd like us to take away about your chat experience with NICE CXone?",           type: "text"   },
  { id: "q9",  text: "Provide any specific suggestions you have for improving the chat experience. Enter your comments below.",              type: "text"   },
  { id: "q10", text: "Thinking about NICE CXone's services, how likely are you to recommend us to a friend or family member?",               type: "nps"    },
  { id: "q11", text: "Thinking about NICE CXone's services, how likely are you to recommend us to a colleague or a friend?",                 type: "nps"    },
  { id: "q12", text: "Please describe the factors that contributed to your stated likelihood to recommend NICE CXone?",                      type: "text"   },
];

const Q_TYPE_META = {
  scale:  { label: "1–5 Scale",    color: "var(--color-fg-action)",    bg: "var(--color-bg-active-subtle)" },
  nps:    { label: "0–10 Scale",   color: "#6d28d9",                   bg: "#ede9fe" },
  yesno:  { label: "Yes / No",     color: "#166534",                   bg: "#dcfce7" },
  select: { label: "Single Select",color: "#92400e",                   bg: "#fef3c7" },
  text:   { label: "Free Text",    color: "var(--color-fg-secondary)", bg: "rgba(0,0,0,0.05)" },
};

// ── Question Wizard — modal that opens when Standard Questionnaire is chosen ───
// selected items are objects: { id, scaleLabels: ["","","","",""], fallbackText }
function QuestionWizard({ channelLabel, initialSelected, onSave, onCancel }) {
  const MAX = 5;
  const dragRef = React.useRef(null);
  const [selected, setSelected] = React.useState(
    (initialSelected || []).map(q =>
      typeof q === "string" ? { id: q, scaleLabels: ["","","","",""], fallbackText: "" } : q
    )
  );
  const [dragOverIdx, setDragOverIdx] = React.useState(null);
  const [dragOverBank, setDragOverBank] = React.useState(false);
  const [expandedIds, setExpandedIds] = React.useState({});

  const selectedIds = selected.map(q => q.id);
  const available = QUESTION_BANK.filter(q => !selectedIds.includes(q.id));
  const atMax = selected.length >= MAX;

  const addQuestion = (id) => {
    if (atMax) return;
    const qDef = QUESTION_BANK.find(x => x.id === id);
    const emptyLabels = qDef && qDef.type === "nps" ? Array(11).fill("") : ["","","","",""];
    const yesnoLabels = qDef && qDef.type === "yesno" ? ["Yes", "No"] : undefined;
    setSelected(prev => [...prev, { id, editedText: qDef ? qDef.text : "", scaleLabels: emptyLabels, yesnoLabels, displayStyle: "Quick Reply", menuLabel: "", fallbackText: (qDef && qDef.fallbackText) || "" }]);
    setExpandedIds(prev => ({ ...prev, [id]: true }));
  };
  const removeQuestion = (id) => {
    setSelected(prev => prev.filter(q => q.id !== id));
    setExpandedIds(prev => { const n = {...prev}; delete n[id]; return n; });
  };
  const updateField = (id, field, value) => {
    setSelected(prev => prev.map(q => q.id === id ? { ...q, [field]: value } : q));
  };
  const updateScaleLabel = (id, idx, value) => {
    if (value.length > 20) return;
    setSelected(prev => prev.map(q => {
      if (q.id !== id) return q;
      const labels = [...(q.scaleLabels || ["","","","",""])];
      labels[idx] = value;
      return { ...q, scaleLabels: labels };
    }));
  };
  const updateYesnoLabel = (id, idx, value) => {
    setSelected(prev => prev.map(q => {
      if (q.id !== id) return q;
      const labels = [...(q.yesnoLabels || ["Yes", "No"])];
      labels[idx] = value;
      return { ...q, yesnoLabels: labels };
    }));
  };
  const toggleExpanded = (id) => setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }));

  const handleDropOnSelected = (e, targetIdx) => {
    e.preventDefault(); e.stopPropagation();
    const src = dragRef.current;
    if (!src) return;
    if (src.type === "bank") {
      if (atMax) return;
      const newItem = { id: src.id, scaleLabels: ["","","","",""], fallbackText: "" };
      const next = [...selected]; next.splice(targetIdx, 0, newItem); setSelected(next);
      setExpandedIds(prev => ({ ...prev, [src.id]: true }));
    } else if (src.type === "selected") {
      const next = [...selected];
      const [moved] = next.splice(src.index, 1);
      const at = src.index < targetIdx ? targetIdx - 1 : targetIdx;
      next.splice(at, 0, moved); setSelected(next);
    }
    setDragOverIdx(null); dragRef.current = null;
  };
  const handleDropOnBank = (e) => {
    e.preventDefault();
    const src = dragRef.current;
    if (src && src.type === "selected") removeQuestion(src.id);
    dragRef.current = null; setDragOverBank(false);
  };

  return ReactDOM.createPortal(
    <div style={{ position: "fixed", inset: 0, zIndex: 800, display: "flex", alignItems: "stretch", justifyContent: "center", background: "rgba(0,0,0,0.48)" }}
      onClick={e => { if (e.target === e.currentTarget) onCancel(); }}>
      <div style={{ position: "relative", background: "var(--lyra-white)", width: "100%", maxWidth: 960, margin: "32px auto", borderRadius: 16, display: "flex", flexDirection: "column", boxShadow: "0 20px 48px rgba(0,0,0,0.18)", overflow: "hidden" }}
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ padding: "20px 28px 16px", borderBottom: "1px solid rgba(0,0,0,0.08)", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexShrink: 0 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--color-fg-action)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
              <h2 style={{ font: "600 16px/22px var(--font-sans)", color: "var(--color-fg-default)", margin: 0 }}>Configure Questions — {channelLabel}</h2>
            </div>
            <p style={{ font: "400 13px/18px var(--font-sans)", color: "var(--color-fg-secondary)", margin: 0 }}>
              Select up to {MAX} questions. For each, define the scale anchors (1 = lowest, 5 = highest) and a fallback text for voice/IVR delivery.
            </p>
          </div>
          <button onClick={onCancel} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-fg-secondary)", padding: 4, flexShrink: 0, borderRadius: 6 }}>
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><line x1="12" y1="4" x2="4" y2="12"/><line x1="4" y1="4" x2="12" y2="12"/></svg>
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 28px", display: "grid", gridTemplateColumns: "2fr 3fr", gap: 24 }}>

          {/* Left: Question Bank */}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <span style={{ font: "500 12px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Question Bank</span>
              <span style={{ font: "400 12px/16px var(--font-sans)", color: "var(--color-fg-secondary)" }}>{available.length} available</span>
            </div>
            <div onDragOver={e => { e.preventDefault(); setDragOverBank(true); }} onDragLeave={() => setDragOverBank(false)} onDrop={handleDropOnBank}
              style={{ flex: 1, border: "1px solid rgba(0,0,0,0.10)", borderRadius: 10, padding: 10, background: dragOverBank ? "rgba(0,0,0,0.03)" : "#fafafa", overflowY: "auto", minHeight: 400, transition: "background 0.12s" }}>
              {available.length === 0 && (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 200, gap: 8, color: "var(--color-fg-secondary)", font: "400 13px/18px var(--font-sans)", textAlign: "center" }}>
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  All questions added
                </div>
              )}
              {available.map((q, i) => {
                const tm = Q_TYPE_META[q.type] || Q_TYPE_META.text;
                return (
                  <div key={q.id} draggable onDragStart={() => { dragRef.current = { type: "bank", id: q.id }; }} onClick={() => addQuestion(q.id)}
                    title={atMax ? "Maximum 5 questions reached" : "Click or drag to add"}
                    style={{ padding: "10px 12px", marginBottom: 8, borderRadius: 8, background: "#fff", border: "1px solid rgba(0,0,0,0.08)", display: "flex", alignItems: "flex-start", gap: 10, cursor: atMax ? "not-allowed" : "grab", opacity: atMax ? 0.5 : 1, userSelect: "none" }}>
                    <span style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", marginTop: 2, flexShrink: 0 }}>Q{i + 1}</span>
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ font: "400 13px/20px var(--font-sans)", color: "var(--color-fg-default)" }}>{q.text}</span>
                      <span style={{ font: "500 11px/14px var(--font-sans)", color: tm.color, background: tm.bg, padding: "2px 7px", borderRadius: 999, alignSelf: "flex-start" }}>{tm.label}</span>
                    </div>
                    {!atMax && (
                      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="var(--color-fg-action)" strokeWidth="1.8" strokeLinecap="round" style={{ flexShrink: 0, marginTop: 3 }}>
                        <line x1="8" y1="3" x2="8" y2="13"/><line x1="3" y1="8" x2="13" y2="8"/>
                      </svg>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Questions with config */}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <span style={{ font: "500 12px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Survey Questions</span>
              <span style={{ font: "500 12px/16px var(--font-sans)", color: atMax ? "#dc2626" : "var(--color-fg-secondary)", background: atMax ? "#fee2e2" : "rgba(0,0,0,0.05)", padding: "3px 10px", borderRadius: 999 }}>{selected.length} / {MAX}</span>
            </div>
            <div onDragOver={e => { e.preventDefault(); setDragOverIdx(selected.length); }} onDragLeave={() => setDragOverIdx(null)} onDrop={e => handleDropOnSelected(e, selected.length)}
              style={{ flex: 1, border: `2px dashed ${dragOverIdx !== null ? "var(--color-border-active)" : "rgba(0,0,0,0.12)"}`, borderRadius: 10, padding: 10, background: selected.length === 0 ? "#fafafa" : "#fff", minHeight: 400, overflowY: "auto", transition: "border-color 0.15s" }}>
              {selected.length === 0 && (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 240, gap: 10, color: "var(--color-fg-secondary)", font: "400 13px/18px var(--font-sans)", textAlign: "center", padding: "0 24px" }}>
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                  </svg>
                  <div>Click a question in the bank to add it,<br/>or drag it across.</div>
                  <div style={{ font: "400 12px/16px var(--font-sans)" }}>Up to {MAX} questions allowed.</div>
                </div>
              )}
              {selected.map((item, idx) => {
                const q = QUESTION_BANK.find(x => x.id === item.id);
                if (!q) return null;
                const isOver = dragOverIdx === idx;
                const isExpanded = !!expandedIds[item.id];
                return (
                  <React.Fragment key={item.id}>
                    {isOver && <div style={{ height: 3, borderRadius: 2, background: "var(--color-border-active)", margin: "0 0 6px" }}/>}
                    <div style={{ marginBottom: 8, borderRadius: 8, border: "1px solid rgba(0,0,0,0.10)", background: isExpanded ? "#fff" : "#f8fafc", overflow: "hidden" }}>
                      {/* Question row — draggable */}
                      <div draggable onDragStart={() => { dragRef.current = { type: "selected", id: item.id, index: idx }; }}
                        onDragOver={e => { e.preventDefault(); e.stopPropagation(); setDragOverIdx(idx); }}
                        onDrop={e => handleDropOnSelected(e, idx)}
                        style={{ padding: "10px 12px", display: "flex", alignItems: "flex-start", gap: 10, cursor: "grab", userSelect: "none", background: isExpanded ? "rgba(0,0,0,0.02)" : "transparent" }}>
                        <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" style={{ flexShrink: 0, marginTop: 3, color: "rgba(0,0,0,0.25)" }}>
                          <circle cx="5" cy="3.5" r="1.2"/><circle cx="5" cy="8" r="1.2"/><circle cx="5" cy="12.5" r="1.2"/>
                          <circle cx="11" cy="3.5" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="11" cy="12.5" r="1.2"/>
                        </svg>
                        <span style={{ font: "600 12px/16px var(--font-sans)", color: "var(--color-fg-action)", marginTop: 2, flexShrink: 0, minWidth: 16 }}>{idx + 1}</span>
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }} onClick={e => e.stopPropagation()}>
                          <textarea className="fi-input" rows={2}
                            style={{ font: "400 13px/20px var(--font-sans)", padding: "5px 8px", resize: "vertical", cursor: "text", minHeight: 44 }}
                            value={item.editedText !== undefined ? item.editedText : q.text}
                            onChange={e => updateField(item.id, "editedText", e.target.value)}
                            onMouseDown={e => e.stopPropagation()}/>
                          {(() => { const tm = Q_TYPE_META[q.type] || Q_TYPE_META.text; return <span style={{ font: "500 11px/14px var(--font-sans)", color: tm.color, background: tm.bg, padding: "2px 7px", borderRadius: 999, alignSelf: "flex-start" }}>{tm.label}</span>; })()}
                        </div>
                        <button onClick={() => toggleExpanded(item.id)} title={isExpanded ? "Collapse" : "Configure scale & fallback"}
                          style={{ background: "none", border: "none", cursor: "pointer", color: isExpanded ? "var(--color-fg-action)" : "var(--color-fg-secondary)", padding: "2px 4px", flexShrink: 0, borderRadius: 4, lineHeight: 1, display: "flex", alignItems: "center", gap: 4 }}>
                          <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="8" cy="8" r="6"/><line x1="8" y1="5" x2="8" y2="8.5"/><circle cx="8" cy="11" r=".6" fill="currentColor"/></svg>
                          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ transform: isExpanded ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>
                            <polyline points="4 6 8 10 12 6"/>
                          </svg>
                        </button>
                        <button onClick={() => removeQuestion(item.id)} title="Remove"
                          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-fg-secondary)", padding: 2, flexShrink: 0, borderRadius: 4, lineHeight: 1 }}>
                          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><line x1="12" y1="4" x2="4" y2="12"/><line x1="4" y1="4" x2="12" y2="12"/></svg>
                        </button>
                      </div>

                      {/* Expandable config section */}
                      {isExpanded && (
                        <div style={{ padding: "12px 14px 14px", borderTop: "1px solid rgba(0,0,0,0.07)", background: "#fff", display: "flex", flexDirection: "column", gap: 12 }}>
                          {/* Display Style — for scale and select questions */}
                          {(q.type === "scale" || q.type === "select") && (
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                                <span style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Display Style</span>
                                <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" style={{ color: "var(--color-fg-secondary)", flexShrink: 0 }} title="How the answer buttons appear in the digital channel">
                                  <circle cx="8" cy="8" r="6"/><line x1="8" y1="5" x2="8" y2="8.5"/><circle cx="8" cy="11" r=".6" fill="currentColor"/>
                                </svg>
                              </div>
                              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                {["Quick Reply", "List Picker"].map(style => {
                                  const active = (item.displayStyle || "Quick Reply") === style;
                                  return (
                                    <label key={style} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                                      <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${active ? "var(--color-border-active)" : "var(--color-border-soft)"}`, background: active ? "var(--color-border-active)" : "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.15s" }}
                                        onClick={() => updateField(item.id, "displayStyle", style)}>
                                        {active && <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#fff" }}/>}
                                      </div>
                                      <span style={{ font: "400 13px/20px var(--font-sans)", color: "var(--color-fg-default)" }} onClick={() => updateField(item.id, "displayStyle", style)}>{style}</span>
                                    </label>
                                  );
                                })}
                              </div>
                              {(item.displayStyle || "Quick Reply") === "List Picker" && (
                                <div style={{ marginTop: 10 }}>
                                  <div style={{ font: "500 13px/20px var(--font-sans)", color: "var(--color-fg-default)", marginBottom: 6 }}>Menu Label</div>
                                  <input className="fi-input"
                                    style={{ font: "400 13px/20px var(--font-sans)", padding: "6px 10px" }}
                                    placeholder="Select"
                                    value={item.menuLabel || ""}
                                    onChange={e => updateField(item.id, "menuLabel", e.target.value)}/>
                                </div>
                              )}
                            </div>
                          )}
                          {/* Scale labels — for scale (1–5) and nps (0–10) questions */}
                          {(q.type === "scale" || q.type === "nps") && (() => {
                            const points = q.type === "nps" ? [0,1,2,3,4,5,6,7,8,9,10] : [1,2,3,4,5];
                            const lastIdx = points.length - 1;
                            const cols = q.type === "nps" ? "repeat(11, 1fr)" : "repeat(5, 1fr)";
                            return (
                              <div>
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                                  <span style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Scale Labels</span>
                                  <span style={{ font: "400 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)" }}>Max 20 characters each</span>
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: cols, gap: 8 }}>
                                  {points.map((point, idx) => {
                                    const val = (item.scaleLabels || [])[idx] || "";
                                    const isLow = idx === 0, isHigh = idx === lastIdx;
                                    return (
                                      <div key={point}>
                                        <div style={{ font: "500 11px/16px var(--font-sans)", color: isLow ? "var(--lyra-red-500)" : isHigh ? "var(--lyra-green-500)" : "var(--color-fg-secondary)", marginBottom: 4, textAlign: "center" }}>
                                          {point}
                                        </div>
                                        <input className="fi-input" maxLength={20}
                                          style={{ font: "400 12px/18px var(--font-sans)", padding: "6px 8px", textAlign: "center" }}
                                          placeholder={isLow ? "e.g. Very Bad" : isHigh ? "e.g. Excellent" : ""}
                                          value={val}
                                          onChange={e => updateScaleLabel(item.id, idx, e.target.value)}/>
                                        <div style={{ font: "400 10px/14px var(--font-sans)", color: val.length >= 18 ? "var(--lyra-orange-500)" : "var(--color-fg-secondary)", textAlign: "right", marginTop: 2 }}>{val.length}/20</div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })()}
                          {/* Options — for select-type questions */}
                          {q.type === "select" && q.options && (
                            <div>
                              <div style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>Answer Options</div>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                                {q.options.map((opt, i) => (
                                  <span key={i} style={{ font: "400 13px/20px var(--font-sans)", color: "var(--color-fg-default)", background: "rgba(0,0,0,0.05)", border: "1px solid rgba(0,0,0,0.08)", borderRadius: 6, padding: "4px 12px" }}>{opt}</span>
                                ))}
                              </div>
                            </div>
                          )}
                          {/* Yes/No editable labels */}
                          {q.type === "yesno" && (
                            <div>
                              <div style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>Answer Options</div>
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                                {["Yes", "No"].map((defaultLabel, idx) => {
                                  const val = (item.yesnoLabels || ["Yes", "No"])[idx];
                                  return (
                                    <div key={idx}>
                                      <div style={{ font: "500 11px/14px var(--font-sans)", color: "var(--color-fg-secondary)", marginBottom: 4 }}>Option {idx + 1}</div>
                                      <input className="fi-input"
                                        style={{ font: "400 13px/20px var(--font-sans)", padding: "6px 10px" }}
                                        value={val}
                                        placeholder={defaultLabel}
                                        onChange={e => updateYesnoLabel(item.id, idx, e.target.value)}/>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                          {/* Fallback text — not shown for free text questions */}
                          {q.type !== "text" && <div>
                            <div style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>Fallback Text</div>
                            <div style={{ font: "400 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", marginBottom: 6 }}>Plain-text alternative when the rich or interactive message cannot be rendered.</div>
                            <textarea className="fi-input" rows={2} style={{ font: "400 13px/20px var(--font-sans)", padding: "8px 10px", resize: "vertical" }}
                              placeholder={q.type === "yesno"
                                ? `e.g. "${q.text} Please reply by typing 1 for ${(item.yesnoLabels||["Yes","No"])[0]} or 2 for ${(item.yesnoLabels||["Yes","No"])[1]}"`
                                : q.type === "nps"
                                  ? `e.g. "${q.text} Please answer on a 0-10 scale where 10 is Extremely Likely."`
                                  : `e.g. "${q.text} Please answer on a 1–5 scale where 5 is the best."`}
                              value={item.fallbackText}
                              onChange={e => updateField(item.id, "fallbackText", e.target.value)}/>
                          </div>}
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
            {atMax && <div style={{ marginTop: 8, font: "400 12px/16px var(--font-sans)", color: "#dc2626" }}>Maximum of {MAX} questions reached.</div>}
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: "16px 28px", borderTop: "1px solid rgba(0,0,0,0.08)", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, background: "#fff" }}>
          <span style={{ font: "400 13px/18px var(--font-sans)", color: "var(--color-fg-secondary)" }}>
            {selected.length === 0 ? "No questions selected yet." : `${selected.length} question${selected.length !== 1 ? "s" : ""} selected — expand each to configure scale labels and fallback text.`}
          </span>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
            <button className="btn btn-primary" onClick={() => onSave(selected)} disabled={selected.length === 0}
              style={{ opacity: selected.length === 0 ? 0.45 : 1, cursor: selected.length === 0 ? "not-allowed" : "pointer" }}>
              Save Questions
            </button>
          </div>
        </div>

      </div>
    </div>,
    document.body
  );
}

// ── ChannelQuestionMode — compact row + opens wizard on Standard click ─────────
function ChannelQuestionMode({ label, mode, onModeChange, selected, onSelectedChange }) {
  const [wizardOpen, setWizardOpen] = React.useState(false);

  const handleModeClick = (opt) => {
    if (opt === "standard") {
      setWizardOpen(true);
    } else {
      onModeChange("ai");
    }
  };

  const handleWizardSave = (questions) => {
    onSelectedChange(questions);
    onModeChange("standard");
    setWizardOpen(false);
  };

  const handleWizardCancel = () => {
    setWizardOpen(false);
    // if they never saved, revert to ai
    if (mode !== "standard") onModeChange("ai");
  };

  return (
    <>
      {wizardOpen && (
        <QuestionWizard
          channelLabel={label}
          initialSelected={selected}
          onSave={handleWizardSave}
          onCancel={handleWizardCancel}
        />
      )}
      <div style={{ border: "1px solid rgba(0,0,0,0.10)", borderRadius: 10, padding: "14px 16px", background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div style={{ font: "500 14px/20px var(--font-sans)", color: "var(--color-fg-default)", marginBottom: 2 }}>{label}</div>
          {mode === "standard" && selected.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
              <span style={{ font: "400 12px/16px var(--font-sans)", color: "var(--color-fg-secondary)" }}>
                {selected.length} question{selected.length !== 1 ? "s" : ""} configured
              </span>
              <button onClick={() => setWizardOpen(true)}
                style={{ background: "none", border: "none", cursor: "pointer", font: "500 12px/16px var(--font-sans)", color: "var(--color-fg-action)", padding: 0 }}>
                Edit
              </button>
            </div>
          )}
          {mode === "standard" && selected.length === 0 && (
            <div style={{ font: "400 12px/16px var(--font-sans)", color: "#dc2626", marginTop: 4 }}>No questions configured yet — click Configure to add.</div>
          )}
          {mode === "ai" && (
            <div style={{ font: "400 12px/16px var(--font-sans)", color: "var(--color-fg-secondary)", marginTop: 2 }}>Questions adapt to each interaction</div>
          )}
        </div>
        <div style={{ display: "flex", borderRadius: 6, border: "1px solid rgba(0,0,0,0.12)", overflow: "hidden", flexShrink: 0 }}>
          {["ai", "standard"].map(opt => {
            const active = mode === opt;
            return (
              <button key={opt} onClick={() => handleModeClick(opt)}
                style={{ padding: "7px 16px", border: "none", cursor: "pointer", font: "500 13px/18px var(--font-sans)", background: active ? "var(--color-bg-primary)" : "transparent", color: active ? "#fff" : "var(--color-fg-secondary)", transition: "background 0.15s, color 0.15s", borderRight: opt === "ai" ? "1px solid rgba(0,0,0,0.12)" : "none", whiteSpace: "nowrap" }}>
                {opt === "ai" ? "AI Generated" : "Standard Questionnaire"}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

const DEFAULT_DESIGN = {
  name: "Post Interaction CSAT",
  description: "Captures customer satisfaction immediately after each interaction to track quality and identify coaching opportunities.",
  channel: "Digital",
  surveyType: "CSAT (1–5 Star)",
  displayStyle: "Quick Reply",
  listPickerLabel: "Rate your experience",
  welcomeMode: "with-optout",
  welcomeMessage: "We'd love to hear about your experience today. We have just a few quick questions, just two minutes of your time.",
  buttonToStart: "Get started",
  buttonToOptOut: "Not today",
  aiQuestions: true,
  sendGenericQuestion: true,
  questionModeDigital: "ai",
  questionModeIVR: "ai",
  standardQuestionsDigital: [],
  standardQuestionsIVR: [],
  defaultScaleQuestion: "On a scale of 1 to 5, how would you rate your experience today?",
  defaultCommentQuestion: "What could we have done better?",
  maxQuestions: 2,
  freeText: "Conditional",
  expiryMinutes: 2880,
  realtimeAlerts: true,
};

function CreateSurveyDesign({ onCancel, onSave, initial }) {
  const [d, setD] = React.useState(initial || DEFAULT_DESIGN);
  const set = (k, v) => setD(prev => ({ ...prev, [k]: v }));
  const isEdit = !!initial;
  const [activeStep, setActiveStep] = React.useState(0);
  const [visitedSteps, setVisitedSteps] = React.useState(new Set());
  const [saving, setSaving] = React.useState(false);
  const [showPreview, setShowPreview] = React.useState(false);

  function handleSaveTemplate() {
    setSaving(true);
    setTimeout(() => { onSave(d); }, 2500);
  }

  const initialLinkedIds = React.useMemo(() => {
    if (!window.CAMPAIGNS) return [];
    if (initial) return window.CAMPAIGNS.filter(c => c.surveyDesignId === initial.id).map(c => c.id);
    return [1, 2, 7, 10, 5]; // default preview: 3 active, 1 expired, 1 inactive
  }, [initial]);
  const [linkedIds, setLinkedIds] = React.useState(initialLinkedIds);
  const toggleLink = (id) => setLinkedIds(prev =>
    prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
  );

  const STEPS = [
    { n: 0, label: "Identity",         done: !!d.name },
    { n: 1, label: "Survey Content",   done: !!d.defaultScaleQuestion },
    { n: 2, label: "Linked Campaigns", done: linkedIds.length > 0 },
    { n: 3, label: "Summary & Review", done: false },
  ];

  function stepState(s) {
    if (s.n === activeStep) return "active";
    if (visitedSteps.has(s.n) && s.done) return "done";
    if (visitedSteps.has(s.n) && !s.done) return "error";
    return "default";
  }

  function goNext() {
    setVisitedSteps(prev => new Set([...prev, activeStep]));
    setActiveStep(prev => Math.min(prev + 1, 4));
  }

  function goBack() {
    setActiveStep(prev => Math.max(prev - 1, 0));
  }

  const canSave = !!d.name;

  return (
    <div className="pane" style={{ overflow: "hidden" }}>
      {/* Breadcrumb */}
      <div className="crumbs">
        <a href="#" onClick={e => { e.preventDefault(); onCancel(); }}>Survey Templates</a>
        <span className="sep">/</span>
        <span className="last">{isEdit ? d.name : "New Survey Template"}</span>
      </div>

      {/* Page header */}
      <div className="pane-head" style={{ paddingTop: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h1>{isEdit ? d.name : "New Survey Template"}</h1>
          <span style={{
            display: "inline-flex", alignItems: "center", gap: 5,
            padding: "3px 10px", borderRadius: "var(--radius-round)",
            background: d.channel === "IVR" ? "rgba(234,179,8,0.10)" : "var(--color-bg-active-subtle)",
            color: d.channel === "IVR" ? "#92400e" : "var(--color-fg-action)",
            font: "500 12px/16px var(--font-sans)", border: d.channel === "IVR" ? "1px solid rgba(234,179,8,0.25)" : "1px solid rgba(var(--lyra-brand-600-rgb,59,110,215),0.20)",
          }}>
            {d.channel === "IVR" ? (
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M5.2 2.6A6 6 0 0 1 14 8a6 6 0 0 1-2.1 4.6M3 5a5 5 0 0 0 0 6M6.5 6.2a2.5 2.5 0 0 1 0 3.6"/></svg>
            ) : (
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="1" y="3" width="14" height="9" rx="1.5"/><path d="M5 14h6M8 12v2"/></svg>
            )}
            {d.channel === "IVR" ? "IVR" : "Digital"}
          </span>
        </div>
      </div>

      {/* ── Horizontal Wizard Bar ── */}
      <div className="wz-bar">
        <div className="wz-bar-inner">
          {STEPS.map((s, i) => {
            const st = stepState(s);
            const prevDone = i > 0 && stepState(STEPS[i - 1]) === "done";
            return (
              <React.Fragment key={s.n}>
                {i > 0 && <div className={`wz-line ${prevDone ? "done" : ""}`}/>}
                <div className={`wz-step ${st}`} onClick={() => setActiveStep(s.n)}>
                  <div className="wz-node">
                    {st === "done" ? (
                      <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="2 6 5 9.5 10 2.5"/></svg>
                    ) : s.n + 1}
                  </div>
                  <div className="wz-label">{s.label}</div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* ── Wizard body ── */}
      <div className="wz-scroll-area">
        <div className="wz-body" style={{ gridTemplateColumns: "1fr" }}>
          <div className="form-pane sv-form">

          {/* ── Step 0: Identity ── */}
          {activeStep === 0 && (()=>{
            const showErr = visitedSteps.has(0);
            const nameErr = showErr && !d.name;
            return <div className="wz-step-content">
              <div className="setup-section">
                <div className="setup-section-head">
                  <div>
                    <h2 className="setup-section-title">Identity</h2>
                    <p className="setup-section-sub">Name this template so your team knows when to use it.</p>
                  </div>
                </div>
                <div className="setup-section-body">
                  <div className="field-grid-2">
                    <div className="field-cell">
                      <label className="field-label">Template Name<span className="req">*</span><span className="char-counter">{(d.name || "").length}/50</span></label>
                      <input className={`fi-input${nameErr ? " error" : ""}`} placeholder="e.g. Post-Chat CSAT" maxLength={50}
                        aria-invalid={nameErr || undefined}
                        value={d.name} onChange={e => set("name", e.target.value)}/>
                      {nameErr && <div className="field-control"><span className="error-msg">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="8" cy="8" r="6"/><line x1="8" y1="5" x2="8" y2="8.5"/><circle cx="8" cy="11" r=".6" fill="currentColor"/></svg>
                        Template name is required
                      </span></div>}
                    </div>
                    <div className="field-cell">
                      <label className="field-label">
                        Description
                        <span className="char-counter">{(d.description || "").length}/200</span>
                      </label>
                      <textarea className="fi-input" rows={3} maxLength={200} placeholder="What this template is for and which campaigns should use it."
                        value={d.description} onChange={e => set("description", e.target.value)}/>
                      <div className="help">Help your team understand when to apply this template.</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>;
          })()}

          {/* ── Step 1: Survey Content ── */}
          {activeStep === 1 && (()=>{
            const showErr = visitedSteps.has(1);
            const scaleErr = showErr && !d.defaultScaleQuestion;
            return <div className="wz-step-content">

              {/* ── Card 1: Welcome Message ── */}
              <div className="setup-section">
                <div className="setup-section-head">
                  <div>
                    <h2 className="setup-section-title">Welcome Message</h2>
                    <p className="setup-section-sub">Optionally introduce the survey before the first question.</p>
                  </div>
                </div>
                <div className="setup-section-body">
                  <div className="field-cell">
                      <label className="field-label">Message Mode<span className="req">*</span></label>
                      <div className="welcome-mode-radio">
                        {(d.channel === "IVR" ? [
                          { v: "with-optout",    label: "Invitation with Opt Out",    desc: "After hearing the message, the customer can press 1 to decline." },
                          { v: "without-optout", label: "Invitation without Opt Out", desc: "The customer hears the message, then goes to the survey." },
                          { v: "none",           label: "None",                       desc: "Survey starts immediately with no introduction." },
                        ] : [
                          { v: "with-optout",    label: "Invitation with Opt Out",    desc: "Customer can read the invitation & choose to decline it." },
                          { v: "without-optout", label: "Invitation without Opt Out", desc: "Customer sees the invitation & start button only." },
                          { v: "none",           label: "None",                       desc: "Survey starts immediately with no introduction." },
                        ]).map(opt => (
                          <label key={opt.v} className={`welcome-mode-option ${d.welcomeMode === opt.v ? "on" : ""}`}>
                            <input type="radio" name="welcomeMode" value={opt.v}
                              checked={d.welcomeMode === opt.v}
                              onChange={() => set("welcomeMode", opt.v)}/>
                            <span className="dot"/>
                            <span className="body">
                              <span className="title">{opt.label}</span>
                              <span className="desc">{opt.desc}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                    {d.welcomeMode !== "none" && (
                      <div className="field-cell" style={{ marginTop: "var(--space-4)" }}>
                        <label className="field-label">Invitation Text</label>
                        <div style={{ borderRadius: "var(--radius-md)", background: "var(--lyra-slate-50)", border: "1px solid var(--color-border-subtle)", padding: "var(--space-4)" }}>
                          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "var(--space-2)" }}>
                            <span style={{ font: "400 12px/16px var(--font-sans)", color: (d.welcomeMessage || "").length > 220 ? "var(--fi-amber)" : "var(--lyra-slate-400)" }}>
                              {(d.welcomeMessage || "").length}/240
                            </span>
                          </div>
                          <textarea className="fi-input" rows={3} maxLength={240}
                            style={{ resize: "vertical", minHeight: 72, background: "var(--lyra-white)" }}
                            placeholder={`"{{First Name}}", we'd love to hear about your experience today. Just two minutes of your time.`}
                            value={d.welcomeMessage}
                            onChange={e => set("welcomeMessage", e.target.value)}/>
                          {d.channel === "Digital" && (
                            <div style={{ display: "grid", gridTemplateColumns: d.welcomeMode === "with-optout" ? "1fr 1fr" : "1fr", gap: "var(--space-3)", marginTop: "var(--space-4)", paddingTop: "var(--space-3)", borderTop: "1px solid var(--color-border-subtle)" }}>
                              <div>
                                <div style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "var(--space-1)" }}>Start survey button label</div>
                                <input className="fi-input" disabled readOnly value={d.buttonToStart}
                                  style={{ background: "var(--lyra-slate-200)", color: "var(--lyra-slate-600)", cursor: "not-allowed" }}/>
                              </div>
                              {d.welcomeMode === "with-optout" && (
                                <div>
                                  <div style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "var(--space-1)" }}>Opt-out button label</div>
                                  <input className="fi-input" disabled readOnly value={d.buttonToOptOut}
                                    style={{ background: "var(--lyra-slate-200)", color: "var(--lyra-slate-600)", cursor: "not-allowed" }}/>
                                </div>
                              )}
                            </div>
                          )}
                          {d.channel === "IVR" && (
                            <div className="help" style={{ marginTop: "var(--space-3)", padding: "var(--space-2) var(--space-3)", borderRadius: "var(--radius-sm)", background: "rgba(0,0,0,0.03)" }}>
                              On phone surveys, this message is read aloud. The customer presses 1 to start or hangs up to skip.
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                </div>
              </div>

              {/* ── Card 3: Question Configuration ── */}
              <div className="setup-section" style={{ background: "var(--lyra-white)", borderColor: "rgba(0,0,0,0.08)" }}>
                <div className="setup-section-head" style={{ background: "var(--lyra-white)" }}>
                  <div>
                    <h2 className="setup-section-title">Question Configuration</h2>
                    <p className="setup-section-sub">Choose how survey questions are generated per channel. AI Generated adapts to each interaction; Standard Questionnaire lets you pick up to 5 questions from the template library.</p>
                  </div>
                </div>
                <div className="setup-section-body">
                  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    {d.channel === "Digital" && (
                      <ChannelQuestionMode
                        label="Digital Chat"
                        mode={d.questionModeDigital}
                        onModeChange={v => set("questionModeDigital", v)}
                        selected={d.standardQuestionsDigital}
                        onSelectedChange={v => set("standardQuestionsDigital", v)}
                      />
                    )}
                    {d.channel === "IVR" && (
                      <ChannelQuestionMode
                        label="IVR"
                        mode={d.questionModeIVR}
                        onModeChange={v => set("questionModeIVR", v)}
                        selected={d.standardQuestionsIVR}
                        onSelectedChange={v => set("standardQuestionsIVR", v)}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* ── Card 4: Rating Format — shown only when Digital + AI Generated ── */}
              {d.channel === "Digital" && d.questionModeDigital === "ai" && (
              <div className="setup-section">
                <div className="setup-section-head">
                  <div>
                    <h2 className="setup-section-title">Rating Format</h2>
                    <p className="setup-section-sub">Choose the rating scale and how answer options are displayed.</p>
                  </div>
                </div>
                <div className="setup-section-body">
                  <div className="field-cell" style={{ marginBottom: d.displayStyle === "List Picker" ? "var(--space-5)" : 0 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "var(--space-2)" }}>
                      <label className="field-label" style={{ margin: 0 }}>Digital Display Style<span className="req">*</span></label>
                      <button className="clear-link" style={{ fontSize: 13, color: "var(--color-fg-action)", display: "flex", alignItems: "center", gap: 5 }}
                        onClick={() => setShowPreview(true)}>
                        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2"/>
                        </svg>
                        Preview
                      </button>
                    </div>
                    <Segmented options={["Quick Reply", "List Picker"]}
                      value={d.displayStyle} onChange={v => set("displayStyle", v)}/>
                    <div className="help">
                      {d.displayStyle === "Quick Reply"
                        ? "Inline tappable bubbles — fastest to answer, best for mobile."
                        : "Rating options as a scrollable list — good for desktop."}
                    </div>
                  </div>
                  {d.displayStyle === "List Picker" && (
                    <div className="field-cell">
                      <label className="field-label">List Picker Label<span className="req">*</span></label>
                      <input className="fi-input" maxLength={20}
                        placeholder="Rate your experience"
                        value={d.listPickerLabel}
                        onChange={e => set("listPickerLabel", e.target.value)}/>
                      <div className="help">{(d.listPickerLabel || "").length}/20 characters</div>
                    </div>
                  )}
                  {showPreview && ReactDOM.createPortal(
                    <div style={{ position: "fixed", inset: 0, zIndex: 900, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.40)" }}
                      onClick={() => setShowPreview(false)}>
                      <div style={{ background: "var(--lyra-white)", borderRadius: 16, padding: "28px 28px 24px", width: 380, boxShadow: "0px 12px 24px rgba(0,0,0,0.12)" }}
                        onClick={e => e.stopPropagation()}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                          <div>
                            <div style={{ font: "600 15px/20px var(--font-sans)", color: "var(--color-fg-default)" }}>
                              {d.displayStyle === "Quick Reply" ? "Quick Reply" : "List Picker"} Preview
                            </div>
                            <div style={{ font: "400 12px/16px var(--font-sans)", color: "var(--color-fg-secondary)", marginTop: 2 }}>How customers will see the survey</div>
                          </div>
                          <button onClick={() => setShowPreview(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-fg-secondary)", padding: 4 }}>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><line x1="12" y1="4" x2="4" y2="12"/><line x1="4" y1="4" x2="12" y2="12"/></svg>
                          </button>
                        </div>
                        <div style={{ background: "#f5f7f9", borderRadius: 12, padding: "16px 14px", border: "1px solid rgba(0,0,0,0.08)" }}>
                          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--lyra-brand-500)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                              <svg viewBox="0 0 16 16" width="14" height="14" fill="white"><circle cx="8" cy="6" r="3"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" fill="white"/></svg>
                            </div>
                            <div style={{ background: "var(--lyra-white)", borderRadius: "4px 12px 12px 12px", padding: "10px 12px", font: "400 13px/18px var(--font-sans)", color: "var(--color-fg-default)", boxShadow: "0 1px 2px rgba(0,0,0,0.06)", maxWidth: 260 }}>
                              {d.defaultScaleQuestion || "On a scale of 1 to 5, how would you rate your experience today?"}
                            </div>
                          </div>
                          {d.displayStyle === "Quick Reply" ? (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, paddingLeft: 36 }}>
                              {["1", "2", "3", "4", "5"].map(n => (
                                <div key={n} style={{ background: "var(--lyra-white)", border: "1px solid var(--lyra-brand-500)", borderRadius: 20, padding: "6px 14px", font: "500 13px/18px var(--font-sans)", color: "var(--lyra-brand-600)", cursor: "pointer" }}>{n}</div>
                              ))}
                            </div>
                          ) : (
                            <div style={{ paddingLeft: 36 }}>
                              <div style={{ background: "var(--lyra-white)", borderRadius: 10, overflow: "hidden", border: "1px solid rgba(0,0,0,0.08)" }}>
                                {d.listPickerLabel && (
                                  <div style={{ padding: "8px 14px", font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid rgba(0,0,0,0.06)", background: "#f5f7f9" }}>
                                    {d.listPickerLabel}
                                  </div>
                                )}
                                {["1 — Poor", "2 — Fair", "3 — Good", "4 — Very Good", "5 — Excellent"].map((r, i, arr) => (
                                  <div key={r} style={{ padding: "10px 14px", font: "400 13px/18px var(--font-sans)", color: "var(--color-fg-default)", borderBottom: i < arr.length - 1 ? "1px solid rgba(0,0,0,0.06)" : "none", cursor: "pointer" }}>{r}</div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <div style={{ marginTop: 16, font: "400 12px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textAlign: "center" }}>
                          Click outside or press × to close
                        </div>
                      </div>
                    </div>,
                    document.body
                  )}
                </div>
              </div>
              )}

            </div>;
          })()}

          {/* ── Step 2: Linked Campaigns ── */}
          {activeStep === 2 && (
            <div className="wz-step-content">
              <div className="setup-section">
                <div className="setup-section-head">
                  <div>
                    <h2 className="setup-section-title">Linked Campaigns</h2>
                    {isEdit && <p className="setup-section-sub">Campaigns currently using this template. To link or unlink campaigns, edit the individual campaign.</p>}
                  </div>
                </div>
                <div className="setup-section-body">
                  {(!isEdit || d.isDefault) ? (
                    <div style={{
                      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                      padding: "var(--space-10) var(--space-8)", textAlign: "center",
                      background: "var(--lyra-slate-50)", borderRadius: "var(--radius-md)",
                      border: "1px dashed var(--color-border-soft)"
                    }}>
                      <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="var(--lyra-slate-400)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 12 }}>
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                      </svg>
                      <p style={{ font: "500 14px/20px var(--font-sans)", color: "var(--color-fg-default)", margin: "0 0 6px" }}>
                        No campaigns linked yet
                      </p>
                      <p style={{ font: "400 13px/18px var(--font-sans)", color: "var(--color-fg-secondary)", margin: 0, maxWidth: 400 }}>
                        Save this template first, then go to a Campaign and select this template to link it. Linked campaigns will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <LinkedCampaignsTable
                      linkedIds={linkedIds}
                      currentDesignId={initial?.id}
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── Step 3: Summary & Review ── */}
          {activeStep === 3 && (() => {
            const missingRequired = !d.name;
            const SRSection = ({ title, num, children, noEdit }) => (
              <div className="sr-section">
                <div className="sr-section-head">
                  <span className="sr-section-num">{num}</span>
                  <span className="sr-section-title">{title}</span>
                  {!noEdit && (
                    <button className="btn btn-ghost" style={{ marginLeft: "auto", font: "var(--text-body-sm)", color: "var(--color-fg-action)" }}
                      onClick={() => setActiveStep(num - 1)}>
                      <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M11 2.5a2 2 0 0 1 2.8 2.8L5 14l-3.5.8.8-3.5z"/></svg>
                      Edit
                    </button>
                  )}
                </div>
                <div className="sr-section-body">{children}</div>
              </div>
            );
            const SRRow = ({ label, children }) => (
              <div className="sr-row">
                <div className="sr-row-label">{label}</div>
                <div className="sr-row-value">{children || <span style={{ color: "var(--color-fg-secondary)" }}>—</span>}</div>
              </div>
            );
            return (
              <div className="wz-step-content">
                <div style={{ marginBottom: "var(--space-5)" }}>
                  <h2 className="setup-section-title">Summary &amp; Review</h2>
                  <p className="setup-section-sub">Review every setting before saving. Click Edit on any section to go back.</p>
                </div>

                {missingRequired && (
                  <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)", padding: "var(--space-3) var(--space-4)", background: "#fff0f0", border: "1px solid var(--color-status-error)", borderRadius: "var(--radius-md)", marginBottom: "var(--space-4)", font: "var(--text-body-sm)", color: "var(--color-status-error)" }}>
                    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="8" cy="8" r="6"/><line x1="8" y1="5" x2="8" y2="8.5"/><circle cx="8" cy="11" r=".6" fill="currentColor"/></svg>
                    Some required fields are incomplete. Return to the relevant steps to fill them in.
                  </div>
                )}

                <SRSection title="Identity" num={1}>
                  <SRRow label="Template Name">{d.name || <span style={{ color: "var(--color-status-error)" }}>Required</span>}</SRRow>
                  {d.description && <SRRow label="Description">{d.description}</SRRow>}
                </SRSection>

                <SRSection title="Survey Content" num={2}>
                  <SRRow label="Survey Channel">{d.channel || "Digital"}</SRRow>
                  <SRRow label="Welcome Message">
                    {d.welcomeMode === "with-optout"    ? "Invitation with Opt Out" :
                     d.welcomeMode === "without-optout" ? "Invitation without Opt Out" : "None"}
                  </SRRow>
                  {d.welcomeMode !== "none" && d.welcomeMessage && (
                    <SRRow label="Invitation Text">
                      <span style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{d.welcomeMessage}</span>
                    </SRRow>
                  )}
                  {d.channel === "Digital" && d.questionModeDigital === "ai" && (
                    <SRRow label="Display Style">{d.displayStyle || "Quick Reply"}</SRRow>
                  )}
                  {true && <>
                    <SRRow label="Rating Question">{d.defaultScaleQuestion || <span style={{ color: "var(--color-status-error)" }}>Required</span>}</SRRow>
                    {d.defaultCommentQuestion && <SRRow label="Follow-up Question">{d.defaultCommentQuestion}</SRRow>}
                  </>}
                </SRSection>

                <SRSection title="Linked Campaigns" num={3} noEdit>
                  <LinkedCampaignsTable linkedIds={linkedIds} currentDesignId={initial?.id} />
                </SRSection>
              </div>
            );
          })()}

          </div>

        </div>
      </div>

      {/* ── Wizard Footer ── */}
      <div className="wz-footer">
        <button className="btn" onClick={onCancel}>Cancel</button>
        <span style={{ flex: 1 }}/>
        {activeStep < 3 ? (
          <>
            {activeStep > 0 && (
              <button className="btn" onClick={goBack}>← Back</button>
            )}
            <button className="btn primary" onClick={goNext}>
              {activeStep === 2 ? "Review →" : "Next →"}
            </button>
          </>
        ) : (
          <>
            <button className="btn" onClick={goBack}>← Back</button>
            <button className="btn primary" disabled={!canSave} onClick={handleSaveTemplate}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="4 13 10 19 20 5"/></svg>
              {isEdit ? "Save changes" : "Save template"}
            </button>
          </>
        )}
      </div>

      {/* Save success overlay */}
      {saving && ReactDOM.createPortal(
        <div className="activate-overlay">
          <div className="activate-card">
            <div className="activate-ring">
              <svg viewBox="0 0 24 24" width="40" height="40" fill="none"
                stroke="var(--lyra-green-500)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="4 13 10 19 20 5" className="activate-check"/>
              </svg>
            </div>
            <h2 className="activate-title">Template Saved!</h2>
            <p className="activate-sub">"{d.name}" is ready to use in campaigns.</p>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

function LinkedCampaignsTable({ linkedIds, currentDesignId }) {
  const all = window.CAMPAIGNS || [];
  const rows = all.filter(c => linkedIds.includes(c.id) && c.status !== "draft" && c.status !== "inactive");

  return (
    <div>
      {rows.length === 0 ? (
        <div style={{ padding: "var(--space-8)", textAlign: "center", color: "var(--color-fg-secondary)", font: "400 14px/20px var(--font-sans)", background: "var(--lyra-slate-50)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border-subtle)" }}>
          No campaigns are linked to this template yet.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", border: "1px solid var(--color-border-subtle)", borderRadius: "var(--radius-md)", overflow: "hidden" }}>
          {/* Header */}
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 140px",
            padding: "var(--space-2) var(--space-4)",
            background: "var(--lyra-slate-50)",
            borderBottom: "1px solid var(--color-border-subtle)",
          }}>
            <span style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Campaign</span>
            <span style={{ font: "500 11px/16px var(--font-sans)", color: "var(--color-fg-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Status</span>
          </div>
          {/* Rows */}
          {rows.map((c, i) => (
            <div key={c.id} style={{
              display: "grid", gridTemplateColumns: "1fr 140px",
              alignItems: "center",
              padding: "var(--space-3) var(--space-4)",
              borderBottom: i < rows.length - 1 ? "1px solid var(--color-border-subtle)" : "none",
              background: "var(--lyra-white)",
            }}>
              <div>
                <div style={{ font: "500 14px/20px var(--font-sans)", color: "var(--color-fg-default)" }}>{c.name}</div>
                <div style={{ marginTop: 3 }}>
                  <CampaignStateInline status={c.status} hasWorkingCopy={c.hasWorkingCopy}/>
                </div>
              </div>
              <div><StatusPill s={c.status}/></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

Object.assign(window, { SEED_DESIGNS, designById, SurveyDesignsGrid, CreateSurveyDesign, DEFAULT_DESIGN, LinkedCampaignsTable });
