const UI = {

  header() {
    const loggedIn = !!localStorage.getItem("cb-demo-user");

    const header = document.getElementById("app-header");
    if (!header) return;

    header.innerHTML = `
      <nav class="navbar navbar-expand-lg topbar sticky-top">
        <div class="container-fluid px-lg-4">

          <a class="navbar-brand brand" href="index.html">
            <span class="brand-mark">
              <i class="bi bi-code-slash"></i>
            </span>
            Code<span>Bridge</span>
          </a>

          <button
            class="navbar-toggler text-white"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#topNav"
          >
            <i class="bi bi-list"></i>
          </button>

          <div class="collapse navbar-collapse" id="topNav">

            <form class="search-form mx-lg-auto my-3 my-lg-0" action="index.html">
              <i class="bi bi-search"></i>
              <input name="q" placeholder="Search questions, tags, or keywords...">
            </form>

            <div class="d-flex align-items-center gap-3 ms-lg-auto">

              <a
                class="nav-icon notification-bell"
                href="notifications.html"
                title="Notifications"
                aria-label="Notifications"
                style="position: relative;"
              >
                <i class="bi bi-bell"></i>

                <span
                  id="notification-badge"
                  style="
                    display: none;
                    position: absolute;
                    top: -7px;
                    right: -9px;
                    background: #dc3545;
                    color: white;
                    border-radius: 50%;
                    min-width: 19px;
                    height: 19px;
                    padding: 0 5px;
                    font-size: 11px;
                    font-weight: bold;
                    text-align: center;
                    line-height: 19px;
                  "
                >0</span>
              </a>

              <button
                class="nav-icon"
                id="themeToggle"
                type="button"
                title="Switch to light mode"
                aria-label="Switch theme"
              >
                <i class="bi bi-sun"></i>
              </button>

              ${
                loggedIn
                  ? `
                    <a
                      class="btn btn-outline-light btn-sm"
                      href="profile.html"
                    >My Profile</a>

                    <button class="btn btn-outline-light btn-sm" id="logoutButton">
                      Log out
                    </button>
                  `
                  : `
                    <a class="btn btn-outline-light btn-sm" href="login.html">
                      Log in
                    </a>

                    <a class="btn btn-accent btn-sm" href="register.html">
                      Join community
                    </a>
                  `
              }

            </div>
          </div>
        </div>
      </nav>
    `;

    // Load saved theme. Dark mode is the default.
    const savedTheme = localStorage.getItem("cb-theme") || "dark";
    this.applyTheme(savedTheme);

    // Theme toggle
    document.getElementById("themeToggle")
      ?.addEventListener("click", () => {

        const nextTheme = document.body.classList.contains("dark")
          ? "light"
          : "dark";

        this.applyTheme(nextTheme);
      });

    // Logout
    document.getElementById("logoutButton")
      ?.addEventListener("click", async () => {
        await fetch(`${window.CODEBRIDGE_CONFIG.API_BASE_URL}/logout.php`, { method: "POST", credentials: "include" }).catch(() => {});
        localStorage.removeItem("cb-demo-user");
        location.href = "index.html";
      });

    // Load and refresh notification count
    this.updateNotificationBadge();

    // Refresh when the user returns to this tab
    window.addEventListener("focus", () => {
      this.updateNotificationBadge();
    });

    // Refresh every 30 seconds
    setInterval(() => {
      this.updateNotificationBadge();
    }, 30000);
  },

  // Apply selected theme
  applyTheme(theme) {
    const isDark = theme === "dark";

    document.body.classList.toggle("dark", isDark);

    localStorage.setItem("cb-theme", isDark ? "dark" : "light");

    const toggle = document.getElementById("themeToggle");

    if (toggle) {
      toggle.innerHTML = isDark
        ? '<i class="bi bi-sun"></i>'
        : '<i class="bi bi-moon-stars"></i>';

      toggle.title = isDark
        ? "Switch to light mode"
        : "Switch to dark mode";

      toggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
      );
    }
  },

  async updateNotificationBadge() {
    const badge = document.getElementById("notification-badge");
    if (!badge) return;

    try {
      const response = await API.getNotifications();
      const count = Number(response.unread_count || 0);

      badge.textContent = count > 99 ? "99+" : count;
      badge.style.display = count > 0 ? "block" : "none";

    } catch (error) {
      badge.style.display = "none";
      console.error("Could not load notification badge:", error);
    }
  },

  sidebar(active = "") {
    const el = document.getElementById("app-sidebar");
    if (!el) return;

    el.innerHTML = `
      <aside class="sidebar">

        <div class="side-label">MENU</div>

        <a class="side-link ${active === "home" ? "active" : ""}" href="index.html">
          <i class="bi bi-house-door"></i>
          Home
        </a>

        <a class="side-link" href="index.html?sort=trending">
          <i class="bi bi-fire"></i>
          Trending
        </a>

        <a class="side-link" href="index.html?sort=newest">
          <i class="bi bi-chat-square-text"></i>
          Questions
        </a>

        <a class="side-link" href="tags.html">
          <i class="bi bi-tags"></i>
          Tags
        </a>

        <a class="side-link" href="community.html">
          <i class="bi bi-people"></i>
          Community
        </a>

        <a class="side-link ${active === "bookmarks" ? "active" : ""}" href="bookmarks.html">
          <i class="bi bi-bookmark"></i>
          Bookmarks
        </a>

        <div class="side-divider"></div>

        <div class="community-promo">
          <div class="promo-icon">
            <i class="bi bi-people"></i>
          </div>

          <h6>Grow together</h6>

          <p>
            Share your knowledge and help developers worldwide.
          </p>

          <a href="community.html" class="btn btn-light btn-sm w-100">
            Explore community
          </a>
        </div>

      </aside>
    `;
  },

  footer() {
    const el = document.getElementById("app-footer");
    if (!el) return;

    el.innerHTML = `
      <footer class="site-footer">
        ©️ ${new Date().getFullYear()} CodeBridge
        · Built by Good Team.
      </footer>
    `;
  },

  message(target, text, type = "danger") {
    const el = document.getElementById(target);
    if (!el) return;

    el.innerHTML = `
      <div class="alert alert-${type}" role="alert">
        ${escapeHTML(text)}
      </div>
    `;
  },

  questionCard(q) {
    return `
      <article class="question-card">

        <div class="vote-column">

          <button class="vote-btn" data-vote="${Number(q.id)}" data-value="1" aria-label="Upvote">
            <i class="bi bi-chevron-up"></i>
          </button>

          <span class="vote-count">${Number(q.score || 0)}</span>
          <span class="vote-label">votes</span>

          <button class="vote-btn" data-vote="${Number(q.id)}" data-value="-1" aria-label="Downvote">
            <i class="bi bi-chevron-down"></i>
          </button>

        </div>

        <div class="question-content">

          <div class="d-flex justify-content-between gap-2">

            <a class="question-title" href="question.html?id=${Number(q.id)}">
              ${escapeHTML(q.title)}
            </a>

            <button class="vote-btn" data-bookmark="${Number(q.id)}" title="Bookmark">
              <i class="bi bi-bookmark-plus"></i>
            </button>

          </div>

          <p class="question-desc">
            ${escapeHTML(q.body || "")}
          </p>

          <div>
            ${(q.tags || []).map(tag => `
              <a class="tag" href="index.html?q=${encodeURIComponent(tag)}">
                #${escapeHTML(tag)}
              </a>
            `).join("")}
          </div>

          <div class="question-meta">

            <strong>
              ${escapeHTML(
                q.full_name ||
                q.author?.name ||
                q.author_name ||
                "Community member"
              )}
            </strong>

            <a class="comment-link" href="question.html?id=${Number(q.id)}#answer-form"><i class="bi bi-chat"></i> Comment (${Number(q.answer_count || 0)})</a>

            <span>${Number(q.views || 0)} views</span>

            <span class="ms-auto">
              <i class="bi bi-clock"></i>
              ${
                q.created_at
                  ? new Date(q.created_at).toLocaleDateString()
                  : "Recently"
              }
            </span>

          </div>

        </div>
      </article>
    `;
  }
};

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[character])
  );
}

document.addEventListener("DOMContentLoaded", () => {
  UI.header();
  // Keep the side menu on pages that do not have one
  const main = document.querySelector("main");
  if (main && ["tags", "community"].includes(document.body.dataset.page) && !document.getElementById("app-sidebar")) {
    const wrap = document.createElement("div");
    wrap.className = "layout with-menu";
    const menu = document.createElement("div");
    menu.id = "app-sidebar";
    main.before(wrap);
    wrap.append(menu, main);
  }
  UI.sidebar(document.body.dataset.page);
  UI.footer();

  // Highlight the current page in the sidebar
  const file = location.pathname.split("/").pop() || "index.html";
  const sort = new URLSearchParams(location.search).get("sort");
  let current = file;
  if (file === "index.html" && (sort === "trending" || sort === "newest")) current += "?sort=" + sort;
  if (file === "question.html" || file === "ask.html") current = "index.html?sort=newest";
  document.querySelectorAll("#app-sidebar a.side-link").forEach(link => {
    link.classList.toggle("active", link.getAttribute("href") === current);
  });
});