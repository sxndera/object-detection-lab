"use strict";

globalThis.LabDB = (() => {
  const SUPABASE_URL = "https://sypnpuicshhriyughwho.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Vf8ZMoH5XEvrgJc3yWmUOQ_VQgAnQwM";
  const client = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}
  });

  let currentUser = null;
  let currentProfile = null;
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
    .role-badge{display:inline-flex;align-items:center;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.04em}.role-admin{background:#e9f8f1;color:#176443}.role-user{background:#eef3f6;color:#52677a}
    .admin-dialog{border:0;border-radius:12px;padding:0;width:min(900px,calc(100vw - 32px));box-shadow:0 24px 70px #0d223844}.admin-dialog::backdrop{background:#0f223766}.admin-card{padding:20px}.admin-card h3{margin:0 0 6px}.admin-card>p{margin:0 0 16px}.admin-table-wrap{overflow:auto;border:1px solid var(--border);border-radius:9px}.admin-table{width:100%;border-collapse:collapse;min-width:760px;font-size:13px}.admin-table th,.admin-table td{text-align:left;padding:10px;border-bottom:1px solid var(--border);vertical-align:middle}.admin-table th{background:#f5f8fa;color:#415a70}.admin-table tr:last-child td{border-bottom:0}.admin-table select{width:100%;min-width:110px;padding:8px;border:1px solid #aebfcb;border-radius:7px;background:#fff;color:inherit;font:inherit}.admin-status{font-size:12px;color:#52677a;min-height:18px;margin:12px 0}.admin-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}.admin-denied{border:1px solid #efc6c2;background:#fff4f3;color:#8b2e2e;border-radius:9px;padding:14px}
    .history-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:18px 0}.history-stat{border:1px solid var(--border);border-radius:10px;padding:14px;background:#f8fbfc}.history-stat strong{display:block;font-size:26px;color:var(--accent);font-variant-numeric:tabular-nums}.history-stat span{font-size:12px;color:#52677a}
    .history-controls{display:grid;grid-template-columns:minmax(180px,2fr) minmax(150px,1fr) minmax(150px,1fr) auto;gap:10px;margin-bottom:14px}
    .history-table-wrap{overflow:auto;border:1px solid var(--border);border-radius:9px}.history-table{width:100%;border-collapse:collapse;min-width:820px;font-size:13px}.history-table th,.history-table td{text-align:left;padding:10px;border-bottom:1px solid var(--border);vertical-align:top}.history-table th{background:#f5f8fa;color:#415a70;position:sticky;top:0}.history-table tr:last-child td{border-bottom:0}.history-empty{padding:18px;color:#52677a;text-align:center}
    #auth-status,#history-status{font-size:12px;color:#52677a;margin:10px 0 0;overflow-wrap:anywhere}

    .feedback-badge{display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap}.feedback-correct{background:#e9f8f1;color:#176443}.feedback-incorrect{background:#fff0ef;color:#9a3f35}.feedback-none{background:#eef3f6;color:#607485}
    .row-actions{display:flex;gap:6px;flex-wrap:wrap}.feedback-dialog{border:0;border-radius:12px;padding:0;width:min(520px,calc(100vw - 32px));box-shadow:0 24px 70px #0d223844}.feedback-dialog::backdrop{background:#0f223766}.feedback-card{padding:20px}.feedback-card h3{margin:0 0 6px}.feedback-card p{margin:0 0 16px}.feedback-grid{display:grid;gap:12px}.feedback-grid label{display:grid;gap:6px;font-size:12px;font-weight:650;color:#415a70}.feedback-grid select,.feedback-grid textarea{width:100%;padding:10px;border:1px solid #aebfcb;border-radius:7px;background:#fff;color:inherit;font:inherit}.feedback-grid textarea{min-height:100px;resize:vertical}.feedback-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:16px}.feedback-status{font-size:12px;color:#52677a;min-height:18px;margin-top:10px}
    .account-dialog{border:0;border-radius:12px;padding:0;width:min(520px,calc(100vw - 32px));box-shadow:0 24px 70px #0d223844}.account-dialog::backdrop{background:#0f223766}.account-card{padding:20px}.account-card h3{margin:0 0 6px}.account-card p{margin:0 0 16px}.account-manage-grid{display:grid;gap:12px}.account-manage-grid label{display:grid;gap:6px;font-size:12px;font-weight:650;color:#415a70}.account-manage-grid input{width:100%;padding:10px;border:1px solid #aebfcb;border-radius:7px;background:#fff;color:inherit;font:inherit}.account-manage-grid input[readonly]{background:#f5f8fa;color:#607485}.account-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:16px}.account-manage-status{font-size:12px;color:#52677a;min-height:18px;margin-top:10px}
    @media(max-width:820px){.auth-grid,.history-controls{grid-template-columns:1fr}.history-stats{grid-template-columns:1fr}.account-panel,.history-panel,.admin-card{padding:16px}}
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

  const analytics = document.createElement("section");
  analytics.className = "history-panel";
  analytics.setAttribute("aria-label", "Detection analytics");
  analytics.innerHTML = `
    <div class="history-head"><div><h2>Detection analytics</h2><p class="small">Based on up to 100 most recent accessible saved runs. Counts represent predictions, not verified objects.</p></div></div>
    <div class="analytics-controls history-controls">
      <label>From <input type="date" id="analytics-from"></label>
      <label>To <input type="date" id="analytics-to"></label>
      <label>Predicted class <select id="analytics-class"><option value="">All classes</option><option value="airplane">Airplane</option><option value="umbrella">Umbrella</option><option value="fire extinguisher">Fire Extinguisher</option></select></label>
      <button type="button" class="secondary-button" id="analytics-clear">Clear filters</button>
    </div>
    <p id="analytics-status" class="small" role="status"></p>
    <div id="analytics-body" hidden>
      <div class="history-stats"><div class="history-stat"><strong id="analytics-runs">0</strong><span>Matching runs</span></div><div class="history-stat"><strong id="analytics-objects">0</strong><span>Matching predictions</span></div><div class="history-stat"><strong id="analytics-average">—</strong><span>Mean run inference</span></div><div class="history-stat"><strong id="analytics-incorrect">0</strong><span>Incorrect run reports</span></div></div>
      <div class="analytics-grid"><article><h3>Predictions by class</h3><div id="analytics-distribution"></div></article><article><h3>Detection runs by day</h3><div id="analytics-trend"></div></article><article><h3>Mean inference by detector selection</h3><div id="analytics-speed"></div><p class="small">Combined detector runs are grouped separately; timing is per run.</p></article></div>
    </div>`;
  history.after(analytics);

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

  const adminDialog = document.createElement("dialog");
  adminDialog.className = "admin-dialog";
  adminDialog.innerHTML = `
    <section class="admin-card" aria-label="User management">
      <h3>User Management</h3>
      <p class="small">Administrator-only controls for registered application users. Authorization is enforced by Supabase Row Level Security and an admin-only database function.</p>
      <div id="admin-content" class="history-empty">Checking administrator access...</div>
      <p id="admin-status" class="admin-status" role="status" aria-live="polite"></p>
      <div class="admin-actions">
        <button type="button" class="secondary-button" id="admin-refresh">Refresh users</button>
        <button type="button" class="secondary-button" id="admin-close">Close</button>
      </div>
    </section>`;
  document.body.append(adminDialog);

  const byId = id => document.getElementById(id);
  const status = byId("auth-status");
  const historyStatus = byId("history-status");

  function setAuthBusy(value) {
    byId("auth-email").disabled = value;
    byId("auth-password").disabled = value;
    byId("auth-signin").disabled = value;
    byId("auth-signup").disabled = value;
  }

  async function loadCurrentProfile() {
    currentProfile = null;
    if (!currentUser) {
      updateAccountUI();
      return null;
    }

    const {data, error} = await client
      .from("profiles")
      .select("id,email,display_name,app_role,account_status,created_at,updated_at")
      .eq("id", currentUser.id)
      .single();

    if (error) {
      status.textContent = "Signed in, but the application profile could not be loaded: " + error.message;
      updateAccountUI();
      return null;
    }

    currentProfile = data;
    updateAccountUI();
    return data;
  }

  const disabledMessage = "Your account is disabled. Saving detection results, accessing detection history, and submitting feedback are unavailable. Please contact an administrator.";
  function accountActive() { return !!currentUser && currentProfile?.account_status === "active"; }
  function restrictionMessage() { return currentProfile?.account_status === "disabled" ? disabledMessage : "Account status could not be verified. Refresh history or sign in again."; }

  function roleLabel() {
    return currentProfile?.app_role === "admin" ? "Admin" : "User";
  }

  async function loadAdminUsers() {
    const content = byId("admin-content");
    const adminStatus = byId("admin-status");
    content.className = "history-empty";
    content.textContent = "Checking administrator access...";
    adminStatus.textContent = "";

    if (!currentUser) {
      content.textContent = "Sign in before opening User Management.";
      return;
    }

    if (currentProfile?.app_role !== "admin" || currentProfile?.account_status !== "active") {
      content.className = "admin-denied";
      content.textContent = "Access denied. This action is reserved for an active administrator account.";
      adminStatus.textContent = "Supabase also enforces this restriction at the database level.";
      return;
    }

    const {data, error} = await client
      .from("profiles")
      .select("id,email,display_name,app_role,account_status,created_at,updated_at")
      .order("created_at", {ascending:true});

    if (error) {
      content.className = "admin-denied";
      content.textContent = "User list could not be loaded.";
      adminStatus.textContent = error.message;
      return;
    }

    const rows = data || [];
    if (!rows.length) {
      content.className = "history-empty";
      content.textContent = "No registered users were found.";
      return;
    }

    content.className = "admin-table-wrap";
    const table = document.createElement("table");
    table.className = "admin-table";
    table.innerHTML = "<thead><tr><th>User</th><th>Role</th><th>Status</th><th>Created</th><th>Action</th></tr></thead>";
    const body = document.createElement("tbody");

    for (const profile of rows) {
      const tr = document.createElement("tr");

      const userCell = document.createElement("td");
      const label = document.createElement("strong");
      label.textContent = profile.display_name || profile.email || "Registered user";
      const meta = document.createElement("div");
      meta.className = "small";
      meta.textContent = profile.email || profile.id;
      userCell.append(label, meta);

      const roleCell = document.createElement("td");
      const role = document.createElement("select");
      role.innerHTML = '<option value="user">User</option><option value="admin">Admin</option>';
      role.value = profile.app_role || "user";
      roleCell.append(role);

      const statusCell = document.createElement("td");
      const accountStatus = document.createElement("select");
      accountStatus.innerHTML = '<option value="active">Active</option><option value="disabled">Disabled</option>';
      accountStatus.value = profile.account_status || "active";
      statusCell.append(accountStatus);

      const createdCell = document.createElement("td");
      createdCell.textContent = profile.created_at ? new Date(profile.created_at).toLocaleString() : "—";

      const actionCell = document.createElement("td");
      const save = document.createElement("button");
      save.type = "button";
      save.className = "secondary-button";
      save.textContent = profile.id === currentUser.id ? "Current admin" : "Save";

      if (profile.id === currentUser.id) {
        role.disabled = true;
        accountStatus.disabled = true;
        save.disabled = true;
      } else {
        save.onclick = async () => {
          save.disabled = true;
          adminStatus.textContent = `Saving ${profile.email || "user"}...`;

          const {error: updateError} = await client.rpc("admin_update_profile", {
            target_user_id: profile.id,
            new_app_role: role.value,
            new_account_status: accountStatus.value
          });

          if (updateError) {
            adminStatus.textContent = "Administrative update denied or failed: " + updateError.message;
            save.disabled = false;
            return;
          }

          adminStatus.textContent = `User updated: ${profile.email || profile.id}.`;
          await loadAdminUsers();
        };
      }

      actionCell.append(save);
      tr.append(userCell, roleCell, statusCell, createdCell, actionCell);
      body.append(tr);
    }

    table.append(body);
    content.replaceChildren(table);
    adminStatus.textContent = `${rows.length} registered user${rows.length === 1 ? "" : "s"} loaded.`;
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
      const badge = document.createElement("span");
      badge.className = "role-badge " + (currentProfile?.app_role === "admin" ? "role-admin" : "role-user");
      badge.textContent = roleLabel();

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

      const userManagement = document.createElement("button");
      userManagement.type = "button";
      userManagement.className = "secondary-button";
      userManagement.textContent = "User Management";
      userManagement.onclick = async () => {
        adminDialog.showModal();
        await loadAdminUsers();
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
      state.append(email, badge, manage, userManagement, signout);
      if (currentProfile?.account_status === "disabled") {
        status.textContent = disabledMessage;
      } else if (currentProfile) {
        status.textContent = `Signed in as ${roleLabel()}. New photo and batch detections will be saved automatically.`;
      } else {
        status.textContent = "Signed in. Loading application role...";
      }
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
    if (!accountActive()) { feedbackRows = []; return; }
    const {data, error} = await client.from("detection_feedback").select("*").order("created_at", {ascending:false});
    if (error) {
      feedbackRows = [];
      historyStatus.textContent = "Detection history loaded, but feedback could not be loaded: " + error.message;
    } else feedbackRows = data || [];
  }

  function openFeedback(row) {
    if (!accountActive()) { historyStatus.textContent = restrictionMessage(); return; }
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

  const analyticsClasses = ["airplane", "umbrella", "fire extinguisher"];
  const analyticsNames = ["Airplane", "Umbrella", "Fire Extinguisher"];
  function analyticsLabel(p) { return String(p?.label || "").toLowerCase().replaceAll("_", " ").trim(); }
  function analyticsPredictions(row) { return Array.isArray(row.predictions) ? row.predictions : []; }
  function localDay(value) {
    const d = new Date(value);
    if (!Number.isFinite(d.getTime())) return "";
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  }
  function analyticsBars(id, entries, suffix = "") {
    const target = byId(id); target.replaceChildren();
    const max = Math.max(1, ...entries.map(e => e[1]));
    if (!entries.length) { target.textContent = "No matching data."; return; }
    for (const [label, value] of entries) {
      const row = document.createElement("div"); row.className = "analytics-bar-row";
      const name = document.createElement("span"); name.textContent = label;
      const number = document.createElement("strong"); number.textContent = (suffix ? value.toFixed(1) : value) + suffix;
      const track = document.createElement("div"); track.className = "analytics-track";
      const bar = document.createElement("div"); bar.className = "analytics-bar"; bar.style.width = `${100*value/max}%`;
      track.append(bar); row.append(name, number, track); target.append(row);
    }
  }
  function analyticsTrend(entries) {
    const target = byId("analytics-trend"); target.replaceChildren();
    if (!entries.length) { target.textContent = "No matching data."; return; }
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns,"svg"); svg.setAttribute("viewBox","0 0 320 140"); svg.setAttribute("role","img"); svg.setAttribute("aria-label", "Daily detection runs");
    const max = Math.max(1,...entries.map(e=>e[1]));
    const points = entries.map((e,i)=>[entries.length===1?160:20+280*i/(entries.length-1),115-95*e[1]/max]);
    const line = document.createElementNS(ns,"polyline"); line.setAttribute("points",points.map(p=>p.join(",")).join(" ")); line.setAttribute("fill","none"); line.setAttribute("stroke","#176b72"); line.setAttribute("stroke-width","2"); svg.append(line);
    points.forEach(([x,y],i)=>{const dot=document.createElementNS(ns,"circle"); dot.setAttribute("cx",x);dot.setAttribute("cy",y);dot.setAttribute("r",3);dot.setAttribute("fill","#176b72");const title=document.createElementNS(ns,"title");title.textContent=entries[i][0]+": "+entries[i][1];dot.append(title);svg.append(dot);});
    target.append(svg);
    const details=document.createElement("div"); details.className="analytics-days";
    entries.forEach(([day,n])=>{const item=document.createElement("div");item.textContent=`${day}: ${n} run(s)`;details.append(item);});target.append(details);
  }
  function renderAnalytics() {
    const body=byId("analytics-body"), message=byId("analytics-status");
    const controls=["analytics-from","analytics-to","analytics-class","analytics-clear"].map(byId);
    controls.forEach(el=>el.disabled=!accountActive());
    body.hidden=true;
    if (!accountActive()) { message.textContent=currentUser?restrictionMessage():"Sign in to view detection analytics."; return; }
    const from=controls[0].value,to=controls[1].value,cls=controls[2].value;
    if (from && to && from>to) {message.textContent="Start date must not be after end date.";return;}
    const rows=historyRows.filter(r=>{const day=localDay(r.created_at);return day && (!from||day>=from)&&(!to||day<=to)&&(!cls||analyticsPredictions(r).some(p=>analyticsLabel(p)===cls));});
    const predictions=rows.flatMap(analyticsPredictions).filter(p=>!cls||analyticsLabel(p)===cls);
    const times=rows.filter(r=>r.inference_ms!=null&&Number.isFinite(Number(r.inference_ms)));
    const ids=new Set(rows.map(r=>Number(r.id)));
    byId("analytics-runs").textContent=rows.length;
    byId("analytics-objects").textContent=predictions.length;
    byId("analytics-average").textContent=times.length?(times.reduce((a,r)=>a+Number(r.inference_ms),0)/times.length).toFixed(1)+" ms":"—";
    byId("analytics-incorrect").textContent=feedbackRows.filter(f=>f.verdict==="incorrect"&&ids.has(Number(f.detection_id))).length;
    analyticsBars("analytics-distribution",analyticsClasses.map((c,i)=>[analyticsNames[i],predictions.filter(p=>analyticsLabel(p)===c).length]));
    const days=new Map(),groups=new Map();
    rows.forEach(r=>{const d=localDay(r.created_at);days.set(d,(days.get(d)||0)+1);});
    times.forEach(r=>{const k=r.model_selection||"Unknown";if(!groups.has(k))groups.set(k,[]);groups.get(k).push(Number(r.inference_ms));});
    analyticsTrend([...days].sort((a,b)=>a[0].localeCompare(b[0])));
    analyticsBars("analytics-speed",[...groups].map(([k,v])=>[k,v.reduce((a,b)=>a+b,0)/v.length])," ms");
    message.textContent=`${rows.length} matching runs from ${historyRows.length} loaded records. Dates use local time; analytics filters are independent of history filters.`;
    body.hidden=false;
  }
  ["analytics-from","analytics-to","analytics-class"].forEach(id=>byId(id).addEventListener("change",renderAnalytics));
  byId("analytics-clear").onclick=()=>{["analytics-from","analytics-to","analytics-class"].forEach(id=>byId(id).value="");renderAnalytics();};

  function renderHistory() {
    renderAnalytics();
    const content = byId("history-content");
    if (!currentUser) {
      content.className = "history-empty";
      content.textContent = "Sign in to view saved detections.";
      updateStats([]);
      return;
    }
    if (!accountActive()) {
      content.className = "history-empty";
      content.textContent = restrictionMessage();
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
        if (!accountActive()) { historyStatus.textContent = restrictionMessage(); return; }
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
    if (currentUser) await loadCurrentProfile();
    if (!accountActive()) {
      historyRows = []; feedbackRows = [];
      historyStatus.textContent = currentUser ? restrictionMessage() : "";
      renderHistory(); return;
    }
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
    await loadCurrentProfile();
    if (!accountActive()) {
      historyRows = []; feedbackRows = [];
      historyStatus.textContent = restrictionMessage();
      renderHistory();
      return {saved:false, reason:"account-restricted"};
    }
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

  byId("admin-close").onclick = () => adminDialog.close();
  byId("admin-refresh").onclick = loadAdminUsers;

  byId("feedback-cancel").onclick = () => feedbackDialog.close();
  byId("feedback-form").addEventListener("submit", async event => {
    event.preventDefault();
    if (!accountActive()) { byId("feedback-status").textContent = restrictionMessage(); return; }
    if (!activeFeedbackDetectionId) return;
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
    if (!accountActive()) { byId("feedback-status").textContent = restrictionMessage(); return; }
    if (!activeFeedbackDetectionId || !confirm("Delete feedback for this detection?")) return;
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
    currentProfile = null;
    updateAccountUI();
    renderAnalytics();

    if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
      setTimeout(async () => {
        await loadHistory();
      }, 0);
    }
  });

  renderAnalytics();
  return {
    client,
    record,
    loadHistory,
    loadCurrentProfile,
    getUser:() => currentUser,
    getProfile:() => currentProfile
  };
})();