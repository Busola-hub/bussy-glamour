(() => {
  const SUPABASE_URL = "https://zxbvlqmxwzeiwkrtzlwy.supabase.co";
  const SUPABASE_KEY = "sb_publishable_5Lq0r5PYMWFHc-ozFWf7Og_pGzSnHTH";
  const AUTH_REDIRECT_URL = "https://bussy-glamour.vercel.app/admin.html";
  const $ = (id) => document.getElementById(id);
  const status = $("admin-status");
  const authPanel = $("auth-panel");
  const dashboard = $("dashboard-panel");
  const pageSelect = $("page-select");
  const fields = $("page-fields");
  let db;
  let currentSlug = "home";
  let currentContent = {};
  let authBusy = false;
  const pageNames = {home:"Home",about:"About",services:"Services",portfolio:"Portfolio",contact:"Contact"};

  function message(text, bad=false) {
    if (!status) return;
    status.textContent = text;
    status.className = bad ? "admin-status error" : "admin-status";
  }
  function showAuth() {
    authPanel.hidden = false;
    dashboard.hidden = true;
  }
  function showDashboard() {
    authPanel.hidden = true;
    dashboard.hidden = false;
    $("setup-sql").hidden = true;
  }

  async function checkAdmin() {
    try {
      const { data: { session }, error: sessionError } = await db.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session) {
        showAuth();
        message("Enter your admin email and password to sign in.");
        return;
      }
      message("Checking admin access…");
      const { data, error } = await db.rpc("is_current_user_admin");
      if (error) throw error;
      if (data !== true) {
        showAuth();
        $("setup-sql").hidden = false;
        $("setup-sql-code").textContent =
          "insert into public.admin_users (user_id) values ('" + session.user.id + "');";
        message("This account is signed in but does not have admin access. If you already ran the approval SQL successfully, sign out and sign in again.", true);
        return;
      }
      showDashboard();
      message("Admin access confirmed. Loading your website content…");
      await loadPage();
    } catch (error) {
      showAuth();
      message("Connection problem: " + (error?.message || String(error)), true);
    }
  }

  async function loadPage() {
    try {
      const { data, error } = await db.from("site_pages")
        .select("title,content").eq("slug", currentSlug).maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("No saved content was found for the " + currentSlug + " page.");
      currentContent = data.content || {};
      $("page-title").textContent = data.title || pageNames[currentSlug];
      fields.innerHTML = "";
      Object.entries(currentContent).forEach(([key, value]) => {
        if (typeof value !== "string") return;
        const wrap = document.createElement("label");
        wrap.className = "admin-field";
        const label = document.createElement("span");
        label.textContent = key.replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());
        const input = document.createElement(value.length > 90 ? "textarea" : "input");
        input.value = value;
        input.dataset.key = key;
        if (input.tagName === "TEXTAREA") input.rows = 4;
        wrap.append(label, input);
        fields.append(wrap);
      });
      message("Editing the " + pageNames[currentSlug] + " page.");
    } catch (error) {
      message("Could not load this page: " + (error?.message || String(error)), true);
    }
  }

  $("login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (authBusy) return;
    const email = $("admin-email").value.trim();
    const password = $("admin-password").value;
    authBusy = true;
    const submit = $("login-form").querySelector('button[type="submit"]');
    submit.disabled = true;
    message("Signing in…");
    try {
      const { error } = await db.auth.signInWithPassword({email, password});
      if (error) throw error;
      await checkAdmin();
    } catch (error) {
      message("Sign-in failed: " + (error?.message || String(error)), true);
    } finally {
      authBusy = false;
      submit.disabled = false;
    }
  });

  $("signup-button").addEventListener("click", async () => {
    if (authBusy) return;
    const email = $("admin-email").value.trim();
    const password = $("admin-password").value;
    if (!email || password.length < 8) {
      message("Enter your email and a password of at least 8 characters.", true);
      return;
    }
    authBusy = true;
    $("signup-button").disabled = true;
    message("Creating your account…");
    try {
      const { data, error } = await db.auth.signUp({email, password, options: { emailRedirectTo: AUTH_REDIRECT_URL }});
      if (error) throw error;
      if (data.user) {
        $("setup-sql").hidden = false;
        $("setup-sql-code").textContent =
          "insert into public.admin_users (user_id) values ('" + data.user.id + "');";
        message(data.session
          ? "Account created. Your account is signed in; sign out, then sign in again after admin approval."
          : "Account created. Check your email if confirmation is required, then sign in. Your admin approval has already been added in Supabase.");
      } else {
        message("Check your email to finish creating your account.");
      }
    } catch (error) {
      message("Account creation failed: " + (error?.message || String(error)), true);
    } finally {
      authBusy = false;
      $("signup-button").disabled = false;
    }
  });


  $("resend-confirmation-button").addEventListener("click", async () => {
    if (authBusy) return;
    const email = $("admin-email").value.trim();
    if (!email) {
      message("Enter your admin email address first.", true);
      return;
    }
    authBusy = true;
    $("resend-confirmation-button").disabled = true;
    message("Sending a fresh confirmation email…");
    try {
      const { error } = await db.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: AUTH_REDIRECT_URL }
      });
      if (error) throw error;
      message("A new confirmation email has been requested. Check your inbox and Spam folder.");
    } catch (error) {
      message("Could not resend confirmation: " + (error?.message || String(error)), true);
    } finally {
      authBusy = false;
      $("resend-confirmation-button").disabled = false;
    }
  });

  $("logout-button").addEventListener("click", async () => {
    try {
      await db.auth.signOut();
      showAuth();
      message("You have signed out.");
    } catch (error) {
      message("Sign-out failed: " + (error?.message || String(error)), true);
    }
  });

  pageSelect.addEventListener("change", async () => {
    currentSlug = pageSelect.value;
    await loadPage();
  });

  $("save-page-button").addEventListener("click", async () => {
    const updated = {...currentContent};
    fields.querySelectorAll("[data-key]").forEach(el => updated[el.dataset.key] = el.value);
    message("Saving changes…");
    const { error } = await db.from("site_pages")
      .update({content: updated, updated_at: new Date().toISOString()})
      .eq("slug", currentSlug);
    if (error) return message("Could not save changes: " + error.message, true);
    currentContent = updated;
    message(pageNames[currentSlug] + " page saved. Refresh the public website to see your changes.");
  });

  $("copy-sql-button").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("setup-sql-code").textContent);
      message("Admin setup SQL copied.");
    } catch {
      message("Copy was blocked by the browser. Select and copy the SQL text manually.", true);
    }
  });

  try {
    if (!window.supabase?.createClient) {
      showAuth();
      message("The Supabase library did not load. Refresh the page; if this continues, the library URL needs checking.", true);
      return;
    }
    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    showAuth();
    message("Secure connection loaded. Checking your sign-in…");
    checkAdmin();
  } catch (error) {
    showAuth();
    message("Could not start the admin dashboard: " + (error?.message || String(error)), true);
  }
})();