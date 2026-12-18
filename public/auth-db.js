"use strict";

globalThis.LabDB = (() => {
  const SUPABASE_URL = "https://sypnpuicshhriyughwho.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Vf8ZMoH5XEvrgJc3yWmUOQ_VQgAnQwM";
  const client = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}
  });

  let currentUser = null;
  let historyRows = [];
  let feedbackRows = [];
  let activeFeedbackDetectionId = null;

  const style = document.createElement("style");
  style.textContent = `
    .account-panel,.history-panel{background:#fff;border:1px solid var(--border);border-radius:12px;box-shadow:0 3px 12px #142b4008;padding:20px;margin-top:24px}
    .account-head,.history-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
    .account-head h2,.history-head h2{margin:0;font-size:20px}.account-head p,.history-head p{margin:5px 0 0}
    .auth-grid{display:grid;grid-template-columns:minmax(180px,1fr) minmax(180px,1fr) auto auto;gap:10px;margin-top:16px;align-items:end}
    .auth-grid label{font-size:12px;font-weight:650;color:#415a70}.auth-grid input,.history-controls input,.history-controls select{width:100%;padding:10px;border:1px solid #aebfcb;border-radius:7px;background:#fff;color:inherit;font:inherit}
    .secondary-button,.danger-button{padding:10px 14px;border:1px solid #b8cbd3;border-radius:7px;background:#f5fafb;color:#174e58;font-weight:650;cursor:pointer}.danger-button{color:#8b2e2e}
    .account-state{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.account-email{font-weight:700;color:var(--accent)}
    .history-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:18px 0}.history-stat{border:1px solid var(--border);border-radius:10px;padding:14px;background:#f8fbfc}.history-stat strong{display:block;font-size:26px;color:var(--accent);font-variant-numeric:tabular-nums}.history-stat span{font-size:12px;color:#52677a}
    .history-controls{display:grid;grid-template-columns:minmax(180px,2fr) minmax(150px,1fr) minmax(150px,1fr) auto;gap:10px;margin-bottom:14px}
    .history-table-wrap{overflow:auto;border:1px solid var(--border);border-radius:9px}.history-table{width:100%;border-collapse:collapse;min-width:820px;font-size:13px}.history-table th,.history-table td{text-align:left;padding:10px;border-bottom:1px solid var(--border);vertical-align:top}.history-table th{background:#f5f8fa;color:#415a70;position:sticky;top:0}.history-table tr:last-child td{border-bottom:0}.history-empty{padding:18px;color:#52677a;text-align:center}
    #auth-status,#history-status{font-size:12px;color:#52677a;margin:10px 0 0;overflow-wrap:anywhere}

    .feedback-badge{display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap}.feedback-correct{background:#e9f8f1;color:#176443}.feedback-incorrect{background:#fff0ef;color:#9a3f35}.feedback-none{background:#eef3f6;color:#607485}
    .row-actions{display:flex;gap:6px;flex-wrap:wrap}.feedback-dialog{border:0;border-radius:12px;padding:0;width:min(520px,calc(100vw - 32px));box-shadow:0 24px 70px #0d223844}.feedback-dialog::backdrop{background:#0f223766}.feedback-card{padding:20px}.feedback-card h3{margin:0 0 6px}.feedback-card p{margin:0 0 16px}.feedback-grid{display:grid;gap:12px}.feedback-grid label{display:grid;gap:6px;font-size:12px;font-weight:650;color:#415a70}.feedback-grid select,.feedback-grid textarea{width:100%;padding:10px;border:1px solid #aebfcb;border-radius:7px;background:#fff;color:inherit;font:inherit}.feedback-grid textarea{min-height:100px;resize:vertical}.feedback-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:16px}.feedback-status{font-size:12px;color:#52677a;min-height:18px;margin-top:10px}
    .account-dialog{border:0;border-radius:12px;padding:0;width:min(520px,calc(100vw - 32px));box-shadow:0 24px 70px #0d223844}.account-dialog::backdrop{background:#0f223766}.account-card{padding:20px}.account-card h3{margin:0 0 6px}.account-card p{margin:0 0 16px}.account-manage-grid{display:grid;gap:12px}.account-manage-grid label{display:grid;gap:6px;font-size:12px;font-weight:650;color:#415a70}.account-manage-grid input{width:100%;padding:10px;border:1px solid #aebfcb;border-radius:7px;background:#fff;color:inherit;font:inherit}.account-manage-grid input[readonly]{background:#f5f8fa;color:#607485}.account-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:16px}.account-manage-status{font-size:12px;color:#52677a;min-height:18px;margin-top:10px}
    @media(max-width:820px){.auth-grid,.history-controls{grid-template-columns:1fr}.history-stats{grid-template-columns:1fr}.account-panel,.history-panel{padding:16px}}
  `;
  document.head.append(style);

  const account = document.createElement("section");
  account.className = "account-panel";
  account.setAttribute("aria-label", "User account");
  account.innerHTML = `
    <div class="account-head">
      <div><h2>User account</h2><p class="small">Sign in to save detections securely to your personal history.</p></div>
      <div class="account-state" id="account-state"></div>
    </div>
    <form id="auth-form" class="auth-grid">
      <label>Email<input id="auth-email" type="email" autocomplete="email" required placeholder="you@example.com"></label>
      <label>Password<input id="auth-password" type="password" autocomplete="current-password" minlength="8" required placeholder="Minimum 8 characters"></label>
      <button class="secondary-button" id="auth-signin" type="submit">Sign in</button>
      <button class="secondary-button" id="auth-signup" type="button">Create account</button>
    </form>
    <p id="auth-status" role="status" aria-live="polite">Checking account session...</p>`;

  const workspaceHeading = document.querySelector(".section-heading");
  if (workspaceHeading) workspaceHeading.before(account);

  const history = document.createElement("section");
  history.className = "history-panel";
  history.setAttribute("aria-label", "Detection history");
  history.innerHTML = `
    <div class="history-head">
      <div><h2>Detection history</h2><p class="small">Persistent records stored in Supabase and protected by Row Level Security.</p></div>
      <button class="secondary-button" id="history-refresh" type="button">Refresh history</button>
    </div>
    <div class="history-stats">
      <div class="history-stat"><strong id="history-runs">0</strong><span>Saved detection runs</span></div>
      <div class="history-stat"><strong id="history-objects">0</strong><span>Total predictions</span></div>
      <div class="history-stat"><strong id="history-average">0 ms</strong><span>Average ONNX inference</span></div>
      <div class="history-stat"><strong id="history-incorrect">0</strong><span>Incorrect reports</span></div>
    </div>
    <div class="history-controls">
      <input id="history-search" type="search" placeholder="Search filename, model or label">
      <select id="history-model"><option value="">All models</option><option>Airplane</option><option>Umbrella</option><option>Fire Extinguisher</option></select>
      <select id="history-source"><option value="">All sources</option><option value="upload">Upload</option><option value="sample">Sample</option><option value="camera">Camera</option><option value="batch">Batch</option></select>
      <button class="secondary-button" id="history-clear-filters" type="button">Clear filters</button>
    </div>
    <div class="history-table-wrap"><div id="history-content" class="history-empty">Sign in to view saved detections.</div></div>
    <p id="history-status" role="status" aria-live="polite"></p>`;
  document.querySelector("main footer").before(history);

  const feedbackDialog = document.createElement("dialog");
  feedbackDialog.className = "feedback-dialog";
  feedbackDialog.innerHTML = `
    <form method="dialog" class="feedback-card" id="feedback-form">
      <h3>Detection feedback</h3>
      <p class="small" id="feedback-context">Review this saved detection.</p>
      <div class="feedback-grid">
        <label>Verdict
          <select id="feedback-verdict" required>
            <option value="correct">Correct</option>
            <option value="incorrect">Incorrect</option>
          </select>
        </label>
        <label>Correct label (optional)
          <select id="feedback-label">
            <option value="">Not specified</option>
            <option value="No object">No object</option>
            <option value="Airplane">Airplane</option>
            <option value="Umbrella">Umbrella</option>
            <option value="Fire Extinguisher">Fire Extinguisher</option>
            <option value="Other">Other</option>
          </select>
        </label>
        <label>Notes (optional)
          <textarea id="feedback-notes" maxlength="500" placeholder="Example: Umbrella model incorrectly detected my face."></textarea>
        </label>
      </div>
      <p id="feedback-status" class="feedback-status" role="status" aria-live="polite"></p>
      <div class="feedback-actions">
        <button type="button" class="danger-button" id="feedback-delete" hidden>Delete feedback</button>
        <button type="button" class="secondary-button" id="feedback-cancel">Cancel</button>
        <button type="submit" class="secondary-button" id="feedback-save">Save feedback</button>
      </div>
    </form>`;
  document.body.append(feedbackDialog);

  const accountDialog = document.createElement("dialog");
  accountDialog.className = "account-dialog";
  accountDialog.innerHTML = `
    <form method="dialog" class="account-card" id="account-manage-form">
      <h3>Manage account</h3>
      <p class="small">Update your profile name or password. Your email address remains unchanged.</p>
      <div class="account-manage-grid">
        <label>Email
          <input id="account-manage-email" type="email" readonly>
        </label>
        <label>Display name (optional)
          <input id="account-display-name" type="text" maxlength="80" autocomplete="name" placeholder="Your name">
        </label>
        <label>New password (optional)
          <input id="account-new-password" type="password" minlength="8" autocomplete="new-password" placeholder="Leave blank to keep current password">
        </label>
      </div>
      <p id="account-manage-status" class="account-manage-status" role="status" aria-live="polite"></p>
      <div class="account-actions">
        <button type="button" class="secondary-button" id="account-manage-cancel">Cancel</button>
        <button type="submit" class="secondary-button" id="account-manage-save">Save changes</button>
      </div>
    </form>`;
  document.body.append(accountDialog);

  const byId = id => document.getElementById(id);
  const status = byId("auth-status");
  const historyStatus = byId("history-status");

  function setAuthBusy(value) {
    byId("auth-email").disabled = value;
    byId("auth-password").disabled = value;
    byId("auth-signin").disabled = value;
    byId("auth-signup").disabled = value;
  }

  function updateAccountUI() {
    const state = byId("account-state");
    state.replaceChildren();
    const form = byId("auth-form");
    if (currentUser) {
      form.hidden = true;
      const email = document.createElement("span");
      email.className = "account-email";
      const displayName = currentUser.user_metadata?.display_name?.trim();
      email.textContent = displayName ? `${displayName} · ${currentUser.email || "Signed-in user"}` : (currentUser.email || "Signed-in user");
      const manage = document.createElement("button");
      manage.type = "button";
      manage.className = "secondary-button";
      manage.textContent = "Manage account";
      manage.onclick = () => {
        byId("account-manage-email").value = currentUser.email || "";
        byId("account-display-name").value = currentUser.user_metadata?.display_name || "";
        byId("account-new-password").value = "";
        byId("account-manage-status").textContent = "Leave the password blank if you do not want to change it.";
        accountDialog.showModal();
      };
      const signout = document.createElement("button");
      signout.type = "button";
      signout.className = "secondary-button";
      signout.textContent = "Sign out";
      signout.onclick = async () => {
        signout.disabled = true;
        const {error} = await client.auth.signOut();
        if (error) status.textContent = "Sign out failed: " + error.message;
      };
      state.append(email, manage, signout);
      status.textContent = "Signed in. New photo and batch detections will be saved automatically.";
    } else {
      form.hidden = false;
      status.textContent = "Not signed in. Detection still works, but results will not be stored in history.";
    }
  }

  function predictionText(row) {
    if (!Array.isArray(row.predictions) || !row.predictions.length) return "No predictions";
    return row.predictions.map(p => `${String(p.label || "object").replaceAll("_", " ")} ${Math.round(Number(p.score || 0) * 100)}%`).join(", ");
  }

  function feedbackFor(detectionId) {
    return feedbackRows.find(item => Number(item.detection_id) === Number(detectionId)) || null;
  }

  function feedbackBadge(row) {
    const feedback = feedbackFor(row.id);
    const badge = document.createElement("span");
    badge.className = "feedback-badge " + (feedback ? (feedback.verdict === "incorrect" ? "feedback-incorrect" : "feedback-correct") : "feedback-none");
    badge.textContent = feedback ? (feedback.verdict === "incorrect" ? "Incorrect" : "Correct") : "Not reviewed";
    return badge;
  }

  async function loadFeedback() {
    if (!currentUser) { feedbackRows = []; return; }
    const {data, error} = await client.from("detection_feedback").select("*").order("created_at", {ascending:false});
    if (error) {
      feedbackRows = [];
      historyStatus.textContent = "Detection history loaded, but feedback could not be loaded: " + error.message;
    } else feedbackRows = data || [];
  }

  function openFeedback(row) {
    activeFeedbackDetectionId = row.id;
    const existing = feedbackFor(row.id);
    byId("feedback-context").textContent = `${row.filename || "Saved detection"} · ${row.model_selection} · ${row.object_count} prediction${Number(row.object_count) === 1 ? "" : "s"}`;
    byId("feedback-verdict").value = existing?.verdict || "correct";
    byId("feedback-label").value = existing?.corrected_label || "";
    byId("feedback-notes").value = existing?.notes || "";
    byId("feedback-delete").hidden = !existing;
    byId("feedback-status").textContent = existing ? "Existing feedback loaded. You can update or delete it." : "Mark this saved detection as correct or incorrect.";
    feedbackDialog.showModal();
  }

  function filteredRows() {
    const q = byId("history-search").value.trim().toLowerCase();
    const model = byId("history-model").value.toLowerCase();
    const source = byId("history-source").value;
    return historyRows.filter(row => {
      const haystack = `${row.filename || ""} ${row.model_selection || ""} ${predictionText(row)}`.toLowerCase();
      return (!q || haystack.includes(q)) && (!model || String(row.model_selection || "").toLowerCase().includes(model)) && (!source || row.source_type === source);
    });
  }

  function updateStats(rows = historyRows) {
    byId("history-runs").textContent = rows.length;
    byId("history-objects").textContent = rows.reduce((sum, r) => sum + Number(r.object_count || 0), 0);
    const values = rows.map(r => Number(r.inference_ms)).filter(Number.isFinite);
    const avg = values.length ? values.reduce((a,b) => a+b, 0) / values.length : 0;
    byId("history-average").textContent = avg.toFixed(1) + " ms";
    const ids = new Set(rows.map(r => Number(r.id)));
    byId("history-incorrect").textContent = feedbackRows.filter(f => f.verdict === "incorrect" && ids.has(Number(f.detection_id))).length;
  }

  function renderHistory() {
    const content = byId("history-content");
    if (!currentUser) {
      content.className = "history-empty";
      content.textContent = "Sign in to view saved detections.";
      updateStats([]);
      return;
    }
    const rows = filteredRows();
    updateStats(rows);
    if (!rows.length) {
      content.className = "history-empty";
      content.textContent = historyRows.length ? "No records match the current filters." : "No saved detections yet. Run a photo or batch detection.";
      return;
    }
    content.className = "";
    const table = document.createElement("table");
    table.className = "history-table";
    table.innerHTML = "<thead><tr><th>Date</th><th>Source</th><th>File</th><th>Model</th><th>Predictions</th><th>Inference</th><th>Feedback</th><th>Actions</th></tr></thead>";
    const body = document.createElement("tbody");
    for (const row of rows) {
      const tr = document.createElement("tr");
      const values = [
        new Date(row.created_at).toLocaleString(),
        row.source_type,
        row.filename || "—",
        row.model_selection,
        `${row.object_count} — ${predictionText(row)}`,
        row.inference_ms == null ? "—" : Number(row.inference_ms).toFixed(1) + " ms"
      ];
      values.forEach(value => { const td = document.createElement("td"); td.textContent = value; tr.append(td); });
      const feedbackCell = document.createElement("td");
      feedbackCell.append(feedbackBadge(row));
      tr.append(feedbackCell);
      const action = document.createElement("td");
      const actions = document.createElement("div"); actions.className = "row-actions";
      const review = document.createElement("button");
      review.type = "button"; review.className = "secondary-button"; review.textContent = feedbackFor(row.id) ? "Edit feedback" : "Feedback";
      review.onclick = () => openFeedback(row);
      const del = document.createElement("button");
      del.type = "button"; del.className = "danger-button"; del.textContent = "Delete";
      del.onclick = async () => {
        if (!confirm("Delete this detection history record? Its feedback will also be deleted.")) return;
        del.disabled = true;
        const {error} = await client.from("detection_history").delete().eq("id", row.id);
        if (error) historyStatus.textContent = "Delete failed: " + error.message;
        else await loadHistory();
      };
      actions.append(review, del); action.append(actions); tr.append(action); body.append(tr);
    }
    table.append(body); content.replaceChildren(table);
  }

  async function loadHistory() {
    if (!currentUser) { historyRows = []; feedbackRows = []; renderHistory(); return; }
    historyStatus.textContent = "Loading saved detections...";
    const {data, error} = await client.from("detection_history").select("*").order("created_at", {ascending:false}).limit(100);
    if (error) {
      historyRows = [];
      feedbackRows = [];
      historyStatus.textContent = "History could not be loaded: " + error.message;
    } else {
      historyRows = data || [];
      await loadFeedback();
      const shown = filteredRows().length;
      historyStatus.textContent = `${historyRows.length} saved record(s) loaded; ${shown} shown with current filters.`;
    }
    renderHistory();
  }

  async function record({sourceType, filename, models, threshold, boxes, inferenceMs, processingMs, batchId = null}) {
    if (!currentUser) return {saved:false, reason:"not-signed-in"};
    const payload = {
      source_type: sourceType,
      filename: filename || null,
      model_selection: Array.isArray(models) ? models.map(m => m.title || m.id || String(m)).join("; ") : String(models || "Unknown"),
      confidence_threshold: Number(threshold),
      object_count: Array.isArray(boxes) ? boxes.length : 0,
      inference_ms: Number.isFinite(Number(inferenceMs)) ? Number(inferenceMs) : null,
      processing_ms: Number.isFinite(Number(processingMs)) ? Number(processingMs) : null,
      predictions: Array.isArray(boxes) ? boxes.map(b => ({label:b.label, score:Number(b.score), model:b.model, left:Number(b.left), top:Number(b.top), right:Number(b.right), bottom:Number(b.bottom)})) : [],
      batch_id: batchId
    };
    const {error} = await client.from("detection_history").insert(payload);
    if (error) {
      historyStatus.textContent = "Detection completed, but history save failed: " + error.message;
      return {saved:false, error};
    }
    await loadHistory();
    historyStatus.textContent = "Detection saved to your history.";
    return {saved:true};
  }

  byId("auth-form").addEventListener("submit", async event => {
    event.preventDefault(); setAuthBusy(true);
    status.textContent = "Signing in...";
    const {error} = await client.auth.signInWithPassword({email:byId("auth-email").value.trim(), password:byId("auth-password").value});
    if (error) status.textContent = "Sign in failed: " + error.message;
    setAuthBusy(false);
  });

  byId("auth-signup").addEventListener("click", async () => {
    const email = byId("auth-email").value.trim();
    const password = byId("auth-password").value;
    if (!email || password.length < 8) { status.textContent = "Enter a valid email and a password of at least 8 characters."; return; }
    setAuthBusy(true); status.textContent = "Creating account...";
    const {data, error} = await client.auth.signUp({email, password, options:{emailRedirectTo:window.location.origin}});
    if (error) status.textContent = "Account creation failed: " + error.message;
    else if (data.session) status.textContent = "Account created and signed in.";
    else status.textContent = "Account created. Check your email and confirm the address, then return here to sign in.";
    setAuthBusy(false);
  });

  byId("history-refresh").onclick = loadHistory;
  ["history-search","history-model","history-source"].forEach(id => byId(id).addEventListener(id === "history-search" ? "input" : "change", renderHistory));
  byId("history-clear-filters").onclick = () => { byId("history-search").value=""; byId("history-model").value=""; byId("history-source").value=""; renderHistory(); };

  byId("account-manage-cancel").onclick = () => accountDialog.close();
  byId("account-manage-form").addEventListener("submit", async event => {
    event.preventDefault();
    if (!currentUser) return;
    const save = byId("account-manage-save");
    const manageStatus = byId("account-manage-status");
    const displayName = byId("account-display-name").value.trim();
    const password = byId("account-new-password").value;
    if (password && password.length < 8) {
      manageStatus.textContent = "New password must be at least 8 characters.";
      return;
    }
    const updates = {data:{...(currentUser.user_metadata || {}), display_name:displayName || null}};
    if (password) updates.password = password;
    save.disabled = true;
    manageStatus.textContent = "Saving account changes...";
    const {data, error} = await client.auth.updateUser(updates);
    save.disabled = false;
    if (error) {
      manageStatus.textContent = "Account update failed: " + error.message;
      return;
    }
    currentUser = data.user || currentUser;
    byId("account-new-password").value = "";
    updateAccountUI();
    status.textContent = password ? "Account profile and password updated." : "Account profile updated.";
    accountDialog.close();
  });

  byId("feedback-cancel").onclick = () => feedbackDialog.close();
  byId("feedback-form").addEventListener("submit", async event => {
    event.preventDefault();
    if (!currentUser || !activeFeedbackDetectionId) return;
    const save = byId("feedback-save");
    save.disabled = true;
    byId("feedback-status").textContent = "Saving feedback...";
    const payload = {
      user_id: currentUser.id,
      detection_id: activeFeedbackDetectionId,
      verdict: byId("feedback-verdict").value,
      corrected_label: byId("feedback-label").value || null,
      notes: byId("feedback-notes").value.trim() || null
    };
    const {error} = await client.from("detection_feedback").upsert(payload, {onConflict:"user_id,detection_id"});
    save.disabled = false;
    if (error) { byId("feedback-status").textContent = "Feedback save failed: " + error.message; return; }
    await loadFeedback();
    renderHistory();
    historyStatus.textContent = "Feedback saved to Supabase.";
    feedbackDialog.close();
  });
  byId("feedback-delete").onclick = async () => {
    if (!currentUser || !activeFeedbackDetectionId || !confirm("Delete feedback for this detection?")) return;
    const button = byId("feedback-delete"); button.disabled = true;
    const {error} = await client.from("detection_feedback").delete().eq("detection_id", activeFeedbackDetectionId);
    button.disabled = false;
    if (error) { byId("feedback-status").textContent = "Feedback delete failed: " + error.message; return; }
    await loadFeedback();
    renderHistory();
    historyStatus.textContent = "Feedback deleted.";
    feedbackDialog.close();
  };

  client.auth.onAuthStateChange((event, session) => {
    currentUser = session?.user || null;
    updateAccountUI();
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
      setTimeout(loadHistory, 0);
    }
  });

  return {client, record, loadHistory, getUser:() => currentUser};
})();