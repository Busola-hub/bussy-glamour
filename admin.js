(() => {
  const SUPABASE_URL = "https://zxbvlqmxwzeiwkrtzlwy.supabase.co";
  const SUPABASE_KEY = "sb_publishable_5Lq0r5PYMWFHc-ozFWf7Og_pGzSnHTH";
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = (id) => document.getElementById(id);
  const status = $("admin-status");
  const authPanel = $("auth-panel");
  const dashboard = $("dashboard-panel");
  const pageSelect = $("page-select");
  const fields = $("page-fields");
  let currentSlug = "home";
  let currentContent = {};
  const pageNames = {home:"Home",about:"About",services:"Services",portfolio:"Portfolio",contact:"Contact"};
  function message(text, bad=false) { status.textContent = text; status.className = bad ? "admin-status error" : "admin-status"; }
  async function checkAdmin() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) { authPanel.hidden = false; dashboard.hidden = true; return; }
    const { data, error } = await db.rpc("is_current_user_admin");
    if (error || data !== true) {
      authPanel.hidden = false; dashboard.hidden = true;
      const uid = session.user.id;
      $("setup-sql").hidden = false;
      $("setup-sql-code").textContent = "insert into public.admin_users (user_id) values ('" + uid + "');";
      message("Your account is signed in, but it has not been granted admin access yet.", true);
      return;
    }
    authPanel.hidden = true; dashboard.hidden = false;
    $("setup-sql").hidden = true;
    message("You're signed in. Your website content is ready to edit.");
    await loadPage();
  }
  $("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("admin-email").value.trim();
    const password = $("admin-password").value;
    const { error } = await db.auth.signInWithPassword({email,password});
    if (error) return message(error.message, true);
    await checkAdmin();
  });
  $("signup-button").addEventListener("click", async () => {
    const email = $("admin-email").value.trim();
    const password = $("admin-password").value;
    if (!email || password.length < 8) return message("Enter your email and a password of at least 8 characters.", true);
    const { data, error } = await db.auth.signUp({email,password});
    if (error) return message(error.message, true);
    if (data.user) {
      $("setup-sql").hidden = false;
      $("setup-sql-code").textContent = "insert into public.admin_users (user_id) values ('" + data.user.id + "');";
      message("Account created. If email confirmation is enabled, confirm your email, sign in, then run the SQL shown below in Supabase SQL Editor.");
    } else message("Check your email to finish creating your account.");
  });
  $("logout-button").addEventListener("click", async () => { await db.auth.signOut(); location.reload(); });
  pageSelect.addEventListener("change", async () => { currentSlug = pageSelect.value; await loadPage(); });
  async function loadPage() {
    const { data, error } = await db.from("site_pages").select("title,content").eq("slug",currentSlug).maybeSingle();
    if (error) return message(error.message,true);
    currentContent = data?.content || {};
    $("page-title").textContent = data?.title || pageNames[currentSlug];
    fields.innerHTML = "";
    Object.entries(currentContent).forEach(([key,value]) => {
      if (typeof value !== "string") return;
      const wrap = document.createElement("label");
      wrap.className = "admin-field";
      const label = document.createElement("span");
      label.textContent = key.replaceAll("_"," ").replace(/\b\w/g, c=>c.toUpperCase());
      const input = document.createElement(value.length > 90 ? "textarea" : "input");
      input.value = value;
      input.dataset.key = key;
      if (input.tagName === "TEXTAREA") input.rows = 4;
      wrap.append(label,input);
      fields.append(wrap);
    });
    message("Editing " + pageNames[currentSlug] + " page.");
  }
  $("save-page-button").addEventListener("click", async () => {
    const updated = {...currentContent};
    fields.querySelectorAll("[data-key]").forEach(el => updated[el.dataset.key] = el.value);
    const { error } = await db.from("site_pages").update({content:updated,updated_at:new Date().toISOString()}).eq("slug",currentSlug);
    if (error) return message(error.message,true);
    currentContent = updated;
    message(pageNames[currentSlug] + " page saved. Refresh the public website to see your changes.");
  });
  $("copy-sql-button").addEventListener("click", async () => {
    await navigator.clipboard.writeText($("setup-sql-code").textContent);
    message("Admin setup SQL copied. Paste it into Supabase SQL Editor and run it.");
  });
  db.auth.onAuthStateChange(() => { setTimeout(checkAdmin, 0); });
  checkAdmin();
})();