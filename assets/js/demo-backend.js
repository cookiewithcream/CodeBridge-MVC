/* CodeBridge demo backend
 * Replaces the PHP/MySQL API with a browser-only mock so the site works on
 * static hosting (GitHub Pages). Data lives in this visitor's localStorage.
 *
 * Auto-enabled on *.github.io, or anywhere with ?demo=1. Disable with ?demo=0.
 * On a real PHP server this file does nothing, so the real backend is used.
 * Must be loaded BEFORE config.js.
 */
(() => {
  "use strict";

  const params = new URLSearchParams(location.search);
  try {
    if (params.get("demo") === "1") localStorage.setItem("cb-demo-force", "1");
    if (params.get("demo") === "0") localStorage.removeItem("cb-demo-force");
  } catch (_) { /* storage unavailable */ }

  let forced = false;
  try { forced = localStorage.getItem("cb-demo-force") === "1"; } catch (_) { /* ignore */ }
  const enabled = /\.github\.io$/i.test(location.hostname) || forced;
  if (!enabled) return;

  window.CODEBRIDGE_DEMO_BACKEND = true;

  const DEMO_EMAIL = "demo@codebridge.dev";
  const DEMO_PASSWORD = "Demo1234";
  const DB_KEY = "cb-demo-db-v1";
  const SESSION_KEY = "cb-demo-session";

  // In-memory fallback if localStorage is blocked
  let memoryDb = null;
  let memorySession = null;

  const now = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");
  const ago = (minutes) => new Date(Date.now() - minutes * 60000).toISOString().replace(/\.\d+Z$/, "Z");

  async function sha256(text) {
    try {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
    } catch (_) {
      return "plain:" + text;
    }
  }

  function seed() {
    const users = [
      { id: 1, full_name: "Sara Ahmed", email: "sara@example.com", password: "!", role: "member", bio: "Full-stack developer. PHP, Laravel and a lot of coffee.", profile_image: null, created_at: ago(60 * 24 * 30) },
      { id: 2, full_name: "Omar Hassan", email: "omar@example.com", password: "!", role: "member", bio: "Frontend developer who loves CSS and accessibility.", profile_image: null, created_at: ago(60 * 24 * 21) },
      { id: 3, full_name: "Lina Khaled", email: "lina@example.com", password: "!", role: "member", bio: "Backend engineer. Databases and APIs.", profile_image: null, created_at: ago(60 * 24 * 12) },
      { id: 4, full_name: "Youssef Ali", email: "youssef@example.com", password: "!", role: "member", bio: "Learning web development, one bug at a time.", profile_image: null, created_at: ago(60 * 24 * 5) }
    ];
    const questions = [
      { id: 1, user_id: 4, title: "How do I center a div both vertically and horizontally?", body: "I have a card inside a full-height container and I cannot get it to sit in the exact middle of the page. I tried margin auto and text-align center but it only works horizontally. What is the modern way to do this?", language: "en", tags: ["CSS", "HTML"], views: 142, created_at: ago(60 * 5) },
      { id: 2, user_id: 2, title: "What is the difference between PDO and mysqli in PHP?", body: "I am starting a new project and need to choose between PDO and mysqli. Which one is better for security and portability, and does it matter for prepared statements?", language: "en", tags: ["PHP", "MySQL"], views: 98, created_at: ago(60 * 26) },
      { id: 3, user_id: 3, title: "كيف أمنع حقن SQL في تطبيق PHP الخاص بي؟", body: "أعمل على موقع بسيط لتسجيل المستخدمين وأريد التأكد من أن الاستعلامات آمنة. ما هي أفضل الممارسات لمنع هجمات حقن SQL؟", language: "ar", tags: ["PHP", "Security"], views: 77, created_at: ago(60 * 48) },
      { id: 4, user_id: 1, title: "Why does my fetch request fail with a CORS error?", body: "My JavaScript app on localhost:3000 calls an API on localhost:8000 and the browser blocks it with a CORS error. Do I need to change the frontend or the server, and which headers are required?", language: "en", tags: ["JavaScript", "API"], views: 210, created_at: ago(60 * 72) },
      { id: 5, user_id: 2, title: "Best way to structure a small PHP MVC project?", body: "I want to organize controllers, models and views without using a big framework. How would you lay out the folders and handle routing in a project of this size?", language: "en", tags: ["PHP", "MVC"], views: 64, created_at: ago(60 * 96) }
    ];
    const answers = [
      { id: 1, question_id: 1, user_id: 2, body: "Use flexbox on the container: display:flex; align-items:center; justify-content:center; min-height:100vh. That centers the card on both axes.", created_at: ago(60 * 4) },
      { id: 2, question_id: 1, user_id: 1, body: "CSS grid works too: display:grid; place-items:center; min-height:100vh. It is the shortest version.", created_at: ago(60 * 3) },
      { id: 3, question_id: 2, user_id: 3, body: "Prefer PDO. It supports many databases, has named parameters and a consistent API. Both support prepared statements, but PDO is easier to port later.", created_at: ago(60 * 20) },
      { id: 4, question_id: 3, user_id: 1, body: "استخدم دائماً الاستعلامات المجهزة (Prepared Statements) مع PDO، ولا تدمج مدخلات المستخدم مباشرة داخل نص الاستعلام.", created_at: ago(60 * 40) },
      { id: 5, question_id: 4, user_id: 3, body: "CORS is enforced by the browser, so the fix is on the server: send Access-Control-Allow-Origin (and Allow-Headers / Allow-Methods for preflight requests).", created_at: ago(60 * 60) }
    ];
    const votes = [
      { question_id: 1, user_id: 1, value: 1 }, { question_id: 1, user_id: 2, value: 1 }, { question_id: 1, user_id: 3, value: 1 },
      { question_id: 2, user_id: 1, value: 1 }, { question_id: 2, user_id: 4, value: 1 },
      { question_id: 3, user_id: 2, value: 1 },
      { question_id: 4, user_id: 2, value: 1 }, { question_id: 4, user_id: 3, value: 1 }, { question_id: 4, user_id: 4, value: 1 },
      { question_id: 5, user_id: 1, value: 1 }
    ];
    return { users, questions, answers, votes, bookmarks: [], notifications: [], seq: { user: 5, question: 6, answer: 6, notification: 1 } };
  }

  function loadDb() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) { /* fall through */ }
    if (memoryDb) return memoryDb;
    const fresh = seed();
    saveDb(fresh);
    return fresh;
  }

  function saveDb(db) {
    memoryDb = db;
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (_) { /* quota or blocked */ }
  }

  const getSession = () => {
    try { const v = localStorage.getItem(SESSION_KEY); return v ? Number(v) : null; } catch (_) { return memorySession; }
  };
  const setSession = (id) => {
    memorySession = id;
    try {
      if (id) localStorage.setItem(SESSION_KEY, String(id));
      else localStorage.removeItem(SESSION_KEY);
    } catch (_) { /* ignore */ }
  };

  // Double-submit CSRF cookie expected by config.js
  if (!/(?:^|; )cb_csrf=[a-f0-9]{64}/i.test(document.cookie)) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const token = Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
    document.cookie = `cb_csrf=${token}; path=/; SameSite=Lax`;
  }

  const json = (body, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { "Content-Type": "application/json; charset=utf-8" }
  });
  const fail = (message, status = 400) => json({ status: "error", message }, status);

  const userName = (db, id) => (db.users.find(u => u.id === id) || {}).full_name || "Community member";
  const score = (db, qid) => db.votes.filter(v => v.question_id === qid).reduce((s, v) => s + v.value, 0);
  const answerCount = (db, qid) => db.answers.filter(a => a.question_id === qid).length;

  function questionRow(db, q) {
    return {
      id: q.id, user_id: q.user_id, title: q.title, body: q.body, language: q.language,
      created_at: q.created_at, full_name: userName(db, q.user_id),
      score: score(db, q.id), answer_count: answerCount(db, q.id), views: q.views || 0,
      tags: [...q.tags]
    };
  }

  function publicUser(u) {
    return { id: u.id, full_name: u.full_name, email: u.email, role: u.role, bio: u.bio || "", profile_image: u.profile_image || null, created_at: u.created_at };
  }

  function readBody(init) {
    const body = init && init.body;
    if (!body) return {};
    if (typeof body === "string") { try { return JSON.parse(body); } catch (_) { return {}; } }
    if (body instanceof FormData) return body;
    return {};
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  async function handle(endpoint, method, query, init) {
    const db = loadDb();
    const uid = getSession();
    const body = readBody(init);
    const needAuth = () => (uid && db.users.some(u => u.id === uid)) ? null : fail("Please login first.", 401);

    switch (endpoint) {
      case "csrf.php":
        return json({ status: "success" });

      case "register.php": {
        const name = String(body.full_name || body.name || "").trim();
        const email = String(body.email || "").trim().toLowerCase();
        const password = body.password;
        if (!name || name.length > 150 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
            typeof password !== "string" || password.length < 8 || password.length > 72 ||
            !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
          return fail("Enter a valid name, email and password (8+ characters with letters and numbers).", 422);
        }
        if (db.users.some(u => u.email === email)) return fail("Email already registered.", 409);
        const user = { id: db.seq.user++, full_name: name, email, password: await sha256(password), role: "member", bio: "", profile_image: null, created_at: now() };
        db.users.push(user);
        saveDb(db);
        setSession(user.id); // demo: no email verification
        return json({ status: "success", message: "Account created.", user: publicUser(user) }, 201);
      }

      case "login.php": {
        const email = String(body.email || "").trim().toLowerCase();
        const password = body.password;
        if (!email || typeof password !== "string" || !password) return fail("Valid email and password are required.", 422);
        if (email === DEMO_EMAIL && !db.users.some(u => u.email === DEMO_EMAIL)) {
          db.users.push({ id: db.seq.user++, full_name: "Demo User", email: DEMO_EMAIL, password: await sha256(DEMO_PASSWORD), role: "member", bio: "Trying out CodeBridge.", profile_image: null, created_at: now() });
          saveDb(db);
        }
        const user = db.users.find(u => u.email === email);
        if (!user || user.password === "!" || user.password !== await sha256(password)) {
          return fail("Invalid email or password.", 401);
        }
        setSession(user.id);
        return json({ status: "success", message: "Login successful", user: publicUser(user) });
      }

      case "logout.php":
        setSession(null);
        return json({ status: "success", message: "Logged out." });

      case "verify.php": {
        return json({ status: "success", message: "Demo mode: verification is not required.", user: uid ? publicUser(db.users.find(u => u.id === uid)) : undefined });
      }

      case "me.php":
      case "profile.php": {
        const denied = needAuth(); if (denied) return denied;
        const u = publicUser(db.users.find(x => x.id === uid));
        delete u.email;
        return json({ status: "success", user: u, data: u });
      }

      case "update-profile.php": {
        const denied = needAuth(); if (denied) return denied;
        const name = String(body.full_name || "").trim();
        const bio = String(body.bio || "").trim();
        if (!name || name.length > 150 || bio.length > 500) return fail("Enter a valid name and bio (maximum 500 characters).", 422);
        const u = db.users.find(x => x.id === uid);
        u.full_name = name; u.bio = bio; saveDb(db);
        return json({ status: "success", message: "Profile updated successfully.", user: { full_name: name, bio } });
      }

      case "upload-profile-image.php": {
        const denied = needAuth(); if (denied) return denied;
        const file = body instanceof FormData ? body.get("profile_image") : null;
        if (!file || !/^image\//.test(file.type || "")) return fail("Please choose an image file.", 422);
        if (file.size > 1.5 * 1024 * 1024) return fail("Demo mode: image must be under 1.5 MB.", 422);
        const url = await fileToDataUrl(file);
        db.users.find(x => x.id === uid).profile_image = url;
        saveDb(db);
        return json({ status: "success", message: "Profile image updated.", profile_image: url });
      }

      case "questions.php": {
        if (method === "POST") {
          const denied = needAuth(); if (denied) return denied;
          const title = String(body.title || "").trim();
          const text = String(body.body || "").trim();
          let lang = String(body.language || "en");
          let tags = body.tags || [];
          if (title.length < 12 || title.length > 220 || text.length < 20) return fail("Please enter a valid title and question details.", 422);
          if (!["en", "ar"].includes(lang)) lang = "en";
          if (typeof tags === "string") tags = tags.split(",");
          if (!Array.isArray(tags)) tags = [];
          tags = [...new Set(tags.map(t => String(t).trim().slice(0, 100)).filter(Boolean))];
          const q = { id: db.seq.question++, user_id: uid, title, body: text, language: lang, tags, views: 0, created_at: now() };
          db.questions.push(q); saveDb(db);
          return json({ status: "success", message: "Question published successfully.", question_id: q.id }, 201);
        }
        const term = String(query.get("q") || "").trim().toLowerCase();
        const lang = String(query.get("language") || "all");
        const sort = String(query.get("sort") || "newest");
        let rows = db.questions.map(q => questionRow(db, q));
        if (term) rows = rows.filter(q => q.title.toLowerCase().includes(term) || q.body.toLowerCase().includes(term));
        if (lang !== "all") rows = rows.filter(q => q.language === lang);
        rows.sort((a, b) => sort === "trending"
          ? (b.score - a.score) || b.created_at.localeCompare(a.created_at)
          : b.created_at.localeCompare(a.created_at));
        rows = rows.slice(0, 100);
        return json({ status: "success", questions: rows, data: rows });
      }

      case "question.php": {
        const id = parseInt(query.get("id"), 10);
        if (!id || id < 1) return fail("Invalid question ID.", 400);
        const q = db.questions.find(x => x.id === id);
        if (!q) return fail("Question not found.", 404);
        q.views = (q.views || 0) + 1; saveDb(db);
        const row = questionRow(db, q);
        return json({ status: "success", question: row, data: row });
      }

      case "answers.php": {
        if (method === "POST") {
          const denied = needAuth(); if (denied) return denied;
          const qid = parseInt(body.question_id, 10);
          const text = String(body.body || "").trim();
          if (!qid || qid < 1 || text.length < 5) return fail("Provide a valid question ID and an answer of at least 5 characters.", 422);
          const q = db.questions.find(x => x.id === qid);
          if (!q) return fail("Question not found.", 404);
          const a = { id: db.seq.answer++, question_id: qid, user_id: uid, body: text, created_at: now() };
          db.answers.push(a);
          if (q.user_id !== uid) {
            db.notifications.push({ id: db.seq.notification++, user_id: q.user_id, actor_id: uid, question_id: qid, answer_id: a.id, type: "answer", message: "answered your question.", is_read: 0, created_at: now() });
          }
          saveDb(db);
          return json({ status: "success", message: "Answer posted successfully.", answer: { ...a, full_name: userName(db, uid) } }, 201);
        }
        const qid = parseInt(query.get("question_id"), 10);
        if (!qid || qid < 1) return fail("Invalid question ID.", 400);
        const rows = db.answers.filter(a => a.question_id === qid)
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map(a => ({ ...a, full_name: userName(db, a.user_id) }));
        return json({ status: "success", answers: rows, data: rows });
      }

      case "tags.php": {
        const counts = new Map();
        db.questions.forEach(q => q.tags.forEach(t => counts.set(t, (counts.get(t) || 0) + 1)));
        const rows = [...counts.entries()]
          .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]))
          .map(([name, n], i) => ({ id: i + 1, name, questions_count: n, count: n }));
        return json({ status: "success", tags: rows, data: rows });
      }

      case "stats.php": {
        const stats = { users: db.users.length, questions: db.questions.length, answers: db.answers.length };
        return json({ status: "success", stats, data: stats });
      }

      case "members.php": {
        const rows = [...db.users].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 100)
          .map(u => ({ id: u.id, full_name: u.full_name, bio: u.bio || "", profile_image: u.profile_image || null, created_at: u.created_at }));
        return json({ status: "success", members: rows, users: rows, data: rows });
      }

      case "vote.php": {
        const denied = needAuth(); if (denied) return denied;
        const qid = parseInt(body.question_id, 10);
        const value = parseInt(body.vote_value ?? body.value, 10);
        if (!qid || ![1, -1].includes(value)) return fail("Invalid question or vote value.", 422);
        if (!db.questions.some(q => q.id === qid)) return fail("Question not found.", 404);
        const existing = db.votes.find(v => v.question_id === qid && v.user_id === uid);
        let message;
        if (existing && existing.value === value) { db.votes.splice(db.votes.indexOf(existing), 1); message = "Vote removed."; }
        else if (existing) { existing.value = value; message = "Vote updated."; }
        else { db.votes.push({ question_id: qid, user_id: uid, value }); message = "Vote saved."; }
        saveDb(db);
        return json({ status: "success", message, score: score(db, qid) });
      }

      case "bookmarks.php": {
        const denied = needAuth(); if (denied) return denied;
        if (method === "POST") {
          const qid = parseInt(body.question_id, 10);
          if (!qid || qid < 1) return fail("Invalid question ID.", 422);
          if (!db.questions.some(q => q.id === qid)) return fail("Question not found.", 404);
          const i = db.bookmarks.findIndex(b => b.user_id === uid && b.question_id === qid);
          const saved = i === -1;
          if (saved) db.bookmarks.push({ user_id: uid, question_id: qid, created_at: now() });
          else db.bookmarks.splice(i, 1);
          saveDb(db);
          return json({ status: "success", bookmarked: saved, message: saved ? "Question bookmarked." : "Bookmark removed." });
        }
        const rows = db.bookmarks.filter(b => b.user_id === uid)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .map(b => db.questions.find(q => q.id === b.question_id)).filter(Boolean)
          .map(q => questionRow(db, q));
        return json({ status: "success", bookmarks: rows, data: rows });
      }

      case "notifications.php": {
        const denied = needAuth(); if (denied) return denied;
        if (method === "POST") {
          if (body.mark_all_read) {
            db.notifications.forEach(n => { if (n.user_id === uid) n.is_read = 1; });
            saveDb(db);
            return json({ status: "success", message: "All notifications marked as read.", unread_count: 0 });
          }
          const id = parseInt(body.notification_id, 10);
          if (!id || id < 1) return fail("Invalid notification ID.", 422);
          const n = db.notifications.find(x => x.id === id && x.user_id === uid);
          if (n) { n.is_read = 1; saveDb(db); }
          return json({ status: "success", message: "Notification marked as read." });
        }
        const rows = db.notifications.filter(n => n.user_id === uid)
          .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 100)
          .map(n => ({
            ...n,
            actor_name: userName(db, n.actor_id),
            question_title: (db.questions.find(q => q.id === n.question_id) || {}).title || ""
          }));
        return json({ status: "success", notifications: rows, unread_count: rows.filter(n => !n.is_read).length });
      }

      case "user-activity.php": {
        let target = parseInt(query.get("user_id"), 10);
        if (!target) {
          const denied = needAuth(); if (denied) return denied;
          target = uid;
        }
        const questions = db.questions.filter(q => q.user_id === target)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .map(q => ({ id: q.id, title: q.title, body: q.body, language: q.language, created_at: q.created_at, score: score(db, q.id), answer_count: answerCount(db, q.id) }));
        const answers = db.answers.filter(a => a.user_id === target)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .map(a => ({ id: a.id, question_id: a.question_id, body: a.body, created_at: a.created_at, question_title: (db.questions.find(q => q.id === a.question_id) || {}).title || "" }));
        return json({ status: "success", questions, answers, stats: { questions_count: questions.length, answers_count: answers.length } });
      }

      default:
        return fail("Not found in demo backend.", 404);
    }
  }

  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const match = url.match(/\/backend\/api\/([a-z-]+\.php)(\?[^#]*)?/i);
    if (!match) return nativeFetch(input, init);
    const method = String(init.method || (input && input.method) || "GET").toUpperCase();
    try {
      return await handle(match[1].toLowerCase(), method, new URLSearchParams(match[2] || ""), init);
    } catch (err) {
      console.error("Demo backend error:", err);
      return fail("Demo backend error.", 500);
    }
  };

  // Small banner so visitors know this is a demo
  document.addEventListener("DOMContentLoaded", () => {
    const bar = document.createElement("div");
    bar.setAttribute("role", "note");
    bar.style.cssText = "position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:2000;background:#2a1a4d;color:#e9ddff;border:1px solid #7c3aed;border-radius:999px;padding:6px 14px;font:13px/1.4 system-ui,sans-serif;box-shadow:0 4px 20px rgba(0,0,0,.4);max-width:92vw;text-align:center";
    const onLogin = /\/login\.html$/i.test(location.pathname);
    bar.textContent = onLogin
      ? `Demo mode. Try ${DEMO_EMAIL} / ${DEMO_PASSWORD} or create an account. Data stays in your browser.`
      : "Demo mode: data is saved only in your browser.";
    const close = document.createElement("button");
    close.textContent = "×";
    close.setAttribute("aria-label", "Dismiss");
    close.style.cssText = "background:none;border:0;color:inherit;font-size:16px;margin-left:8px;cursor:pointer";
    close.onclick = () => bar.remove();
    bar.appendChild(close);
    document.body.appendChild(bar);
  });
})();
