(() => {
  const SUPABASE_URL = "https://zxbvlqmxwzeiwkrtzlwy.supabase.co";
  const SUPABASE_KEY = "sb_publishable_5Lq0r5PYMWFHc-ozFWf7Og_pGzSnHTH";
  if (!window.supabase?.createClient) return;
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const slug = ({ "index.html": "home", "": "home" })[location.pathname.split("/").pop()] || location.pathname.split("/").pop().replace(".html", "");
  const selectors = {
    home: {
      hero_title: ".hero h1", hero_subtitle: ".hero-text", intro_title: ".intro h2",
      intro_text: ".intro .body-copy", services_title: ".services .section-heading h2",
      services_intro: ".services .section-heading > p", portfolio_title: ".gallery .section-heading h2",
      portfolio_intro: ".gallery .section-heading > p", booking_title: ".booking h2",
      booking_intro: ".booking-inner > p:not(.eyebrow)"
    },
    about: {
      heading: ".page-hero h1", intro: ".page-hero p:not(.eyebrow)", approach_heading: ".split-feature h2",
      body: ".split-feature .body-copy:nth-of-type(1)", body_extra: ".split-feature .body-copy:nth-of-type(2)"
    },
    services: {
      heading: ".page-hero h1", intro: ".page-hero p:not(.eyebrow)",
      soft_glam_title: ".service-detail-grid article:nth-child(1) h2", soft_glam_desc: ".service-detail-grid article:nth-child(1) p",
      full_glam_title: ".service-detail-grid article:nth-child(2) h2", full_glam_desc: ".service-detail-grid article:nth-child(2) p",
      bridal_title: ".service-detail-grid article:nth-child(3) h2", bridal_desc: ".service-detail-grid article:nth-child(3) p",
      home_service_title: ".service-detail-grid article:nth-child(4) h2", home_service_desc: ".service-detail-grid article:nth-child(4) p"
    },
    portfolio: { heading: ".page-hero h1", intro: ".page-hero p:not(.eyebrow)" },
    contact: {
      heading: ".page-hero h1", intro: ".page-hero p:not(.eyebrow)", contact_heading: ".contact-layout h2",
      contact_body: ".contact-layout .body-copy"
    }
  };
  db.from("site_pages").select("content").eq("slug", slug).eq("is_published", true).maybeSingle()
    .then(({ data, error }) => {
      if (error || !data?.content) return;
      const fields = selectors[slug] || {};
      Object.entries(fields).forEach(([key, selector]) => {
        const el = document.querySelector(selector);
        const value = data.content[key];
        if (el && typeof value === "string" && value.trim()) el.textContent = value;
      });
    });
})();