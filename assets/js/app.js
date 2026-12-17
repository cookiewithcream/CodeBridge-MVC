document.addEventListener("DOMContentLoaded", async () => {

  console.log("CodeBridge Home Started");

  const questionList = document.getElementById("question-list");
  const searchInput = document.getElementById("question-search");
  const clearSearchButton = document.getElementById("clear-search");

  if (!questionList) return;

  const params = new URLSearchParams(window.location.search);

  // Trending page: its own heading, no welcome banner
  if (params.get("sort") === "trending") {
    document.querySelector(".hero")?.remove();
    const title = document.querySelector(".section-head h2");
    if (title) title.textContent = "Trending questions";
    const text = document.querySelector(".section-head p");
    if (text) text.textContent = "Ranked by votes and comments";
  }

  const state = {
    sort: params.get("sort") || "trending",
    language: params.get("language") || "all",
    search: params.get("q") || ""
  };

  let questions = [];
  let savedBookmarkIds = new Set();

  // =====================================
  // ESCAPE HTML
  // =====================================

  function escapeHTML(value) {
    const div = document.createElement("div");
    div.textContent = String(value ?? "");
    return div.innerHTML;
  }

  // =====================================
  // NORMALIZE SEARCH TEXT
  // =====================================

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFKC")
      .trim();
  }

  // =====================================
  // EXTRACT QUESTIONS
  // =====================================

  function extractQuestions(response) {
    if (Array.isArray(response?.questions)) {
      return response.questions;
    }

    if (Array.isArray(response?.data)) {
      return response.data;
    }

    return [];
  }

  // =====================================
  // EXTRACT BOOKMARKS
  // =====================================

  function extractBookmarks(response) {
    if (Array.isArray(response?.bookmarks)) {
      return response.bookmarks;
    }

    if (Array.isArray(response?.data)) {
      return response.data;
    }

    return [];
  }

  // =====================================
  // CREATE QUESTION CARD
  // =====================================

  function createQuestionCard(question) {

    const id = Number(question.id);
    const score = Number(question.score || 0);
    const answerCount = Number(question.answer_count || 0);
    const isBookmarked = savedBookmarkIds.has(id);

    return `
      <article class="question-card">

        <div class="vote-column">

          <button
            type="button"
            class="vote-btn"
            data-vote="${id}"
            data-value="1"
            aria-label="Upvote"
            title="Upvote"
          >
            <i class="bi bi-chevron-up"></i>
          </button>

          <span class="vote-count" id="vote-count-${id}">
            ${score}
          </span>

          <span class="vote-label">votes</span>

          <button
            type="button"
            class="vote-btn"
            data-vote="${id}"
            data-value="-1"
            aria-label="Downvote"
            title="Downvote"
          >
            <i class="bi bi-chevron-down"></i>
          </button>

        </div>

        <div class="question-content">

          <div class="d-flex justify-content-between gap-2">

            <a
              class="question-title"
              href="question.html?id=${id}"
            >
              ${escapeHTML(question.title)}
            </a>

            <button
              type="button"
              class="vote-btn bookmark-btn"
              data-bookmark="${id}"
              title="${isBookmarked ? "Remove bookmark" : "Bookmark"}"
              aria-label="${isBookmarked ? "Remove bookmark" : "Bookmark"}"
              aria-pressed="${isBookmarked}"
            >
              <i class="bi ${
                isBookmarked
                  ? "bi-bookmark-check-fill"
                  : "bi-bookmark-plus"
              }"></i>
            </button>

          </div>

          <p class="question-desc">
            ${escapeHTML(question.body || "")}
          </p>

          <div class="question-meta">

            <strong>
              ${escapeHTML(question.full_name || "Community member")}
            </strong>

            <span class="answered">
              <a class="comment-link" href="question.html?id=${Number(question.id)}#answer-form"><i class="bi bi-chat"></i> Comment (${answerCount})</a>
            </span>

            <span>
              ${escapeHTML(question.language || "")}
            </span>

            <span class="ms-auto">
              <i class="bi bi-clock"></i>
              ${
                question.created_at
                  ? new Date(question.created_at).toLocaleDateString()
                  : "Recently"
              }
            </span>

          </div>

        </div>

      </article>
    `;
  }

  // =====================================
  // RENDER QUESTIONS
  // =====================================

  function renderQuestions() {

    let filtered = [...questions];

    // Language filter
    if (state.language !== "all") {
      filtered = filtered.filter(question =>
        String(question.language || "").toLowerCase() ===
        state.language.toLowerCase()
      );
    }

    // Search title and body
    if (state.search.trim()) {

      const search = normalizeText(state.search);

      filtered = filtered.filter(question => {

        const title = normalizeText(question.title);
        const body = normalizeText(question.body);
        const author = normalizeText(question.full_name);

        return (
          title.includes(search) ||
          body.includes(search) ||
          author.includes(search)
        );
      });
    }

    // Sorting
    if (state.sort === "newest") {

      filtered.sort((a, b) =>
        new Date(b.created_at || 0) -
        new Date(a.created_at || 0)
      );

    } else if (state.sort === "trending") {

      filtered.sort((a, b) =>
        (Number(b.score || 0) + Number(b.answer_count || 0)) -
        (Number(a.score || 0) + Number(a.answer_count || 0)) ||
        Number(b.answer_count || 0) - Number(a.answer_count || 0)
      );

    } else if (state.sort === "unanswered") {

      filtered = filtered.filter(question =>
        Number(question.answer_count || 0) === 0
      );

      filtered.sort((a, b) =>
        new Date(b.created_at || 0) -
        new Date(a.created_at || 0)
      );
    }

    // Empty state
    if (filtered.length === 0) {

      questionList.innerHTML = `
        <div class="panel empty-state">

          <i class="bi bi-search fs-1"></i>

          <h5 class="mt-3">No questions found</h5>

          <p>
            Try another search term or change your filters.
          </p>

          <button
            type="button"
            class="btn btn-outline-primary"
            id="reset-question-filters"
          >
            Clear filters
          </button>

        </div>
      `;

      document
        .getElementById("reset-question-filters")
        ?.addEventListener("click", resetFilters);

      return;
    }

    questionList.innerHTML = filtered
      .map(createQuestionCard)
      .join("");
  }

  // =====================================
  // RESET FILTERS
  // =====================================

  function resetFilters() {

    state.search = "";
    state.language = "all";
    state.sort = "trending";

    if (searchInput) {
      searchInput.value = "";
    }

    document.querySelectorAll("[data-sort]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.sort === "trending"
      );
    });

    document.querySelectorAll("[data-language]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.language === "all"
      );
    });

    renderQuestions();
    updateURL();
  }

  // =====================================
  // UPDATE URL
  // =====================================

  function updateURL() {

    const url = new URL(window.location.href);

    if (state.search.trim()) {
      url.searchParams.set("q", state.search.trim());
    } else {
      url.searchParams.delete("q");
    }

    if (state.language !== "all") {
      url.searchParams.set("language", state.language);
    } else {
      url.searchParams.delete("language");
    }

    if (state.sort !== "trending") {
      url.searchParams.set("sort", state.sort);
    } else {
      url.searchParams.delete("sort");
    }

    window.history.replaceState({}, "", url);
  }

  // =====================================
  // SEARCH INPUT
  // =====================================

  if (searchInput) {

    searchInput.value = state.search;

    searchInput.addEventListener("input", () => {

      state.search = searchInput.value;

      renderQuestions();
      updateURL();

    });

  }

  // =====================================
  // CLEAR SEARCH
  // =====================================

  if (clearSearchButton) {

    clearSearchButton.addEventListener("click", () => {

      state.search = "";

      if (searchInput) {
        searchInput.value = "";
        searchInput.focus();
      }

      renderQuestions();
      updateURL();

    });

  }

  // =====================================
  // LOAD QUESTIONS
  // =====================================

  async function loadQuestions() {

    questionList.innerHTML = `
      <div class="panel empty-state">
        Loading questions...
      </div>
    `;

    try {

      const response = await API.getQuestions();

      console.log("Questions API response:", response);

      questions = extractQuestions(response);

      renderQuestions();

    } catch (error) {

      console.error("Questions error:", error);

      questionList.innerHTML = `
        <div class="alert alert-warning">
          Could not load questions:
          ${escapeHTML(error.message)}
        </div>
      `;
    }
  }

  // =====================================
  // LOAD BOOKMARKS
  // =====================================

  async function loadBookmarks() {

    try {

      const response = await API.getBookmarks();

      const bookmarks = extractBookmarks(response);

      savedBookmarkIds = new Set(
        bookmarks.map(bookmark => Number(bookmark.id))
      );

      renderQuestions();

    } catch (error) {

      console.error("Bookmarks loading error:", error);
    }
  }

  // =====================================
  // LOAD TAGS
  // =====================================

  async function loadTags() {

    const container = document.getElementById("popular-tags");

    if (!container) return;

    try {

      const response = await API.getTags();

      const tags = Array.isArray(response?.tags)
        ? response.tags
        : Array.isArray(response?.data)
          ? response.data
          : [];

      if (tags.length === 0) {
        container.textContent = "No tags yet.";
        return;
      }

      container.innerHTML = tags.slice(0, 8).map(tag => `
        <div class="tag-row">

          <a href="index.html?q=${encodeURIComponent(tag.name)}">
            #${escapeHTML(tag.name)}
          </a>

          <span>${Number(tag.count || 0)} questions</span>

        </div>
      `).join("");

    } catch (error) {

      console.error("Tags error:", error);

      container.textContent = "Could not load tags.";
    }
  }

  // =====================================
  // LOAD STATISTICS
  // =====================================

  async function loadStats() {

    try {

      const response = await API.getStats();

      const stats = response?.stats || response?.data || {};

      const users = document.getElementById("stat-users");
      const questionCount = document.getElementById("stat-questions");
      const answers = document.getElementById("stat-answers");

      if (users) {
        users.textContent = stats.developers ?? stats.users ?? 0;
      }

      if (questionCount) {
        questionCount.textContent = stats.questions ?? 0;
      }

      if (answers) {
        answers.textContent = stats.answers ?? 0;
      }

    } catch (error) {

      console.error("Statistics error:", error);
    }
  }

  // =====================================
  // VOTING
  // =====================================

  questionList.addEventListener("click", async (event) => {

    const voteButton = event.target.closest("[data-vote]");

    if (!voteButton) return;

    const questionId = Number(voteButton.dataset.vote);
    const voteValue = Number(voteButton.dataset.value);

    if (!questionId || ![1, -1].includes(voteValue)) return;

    const question = questions.find(
      item => Number(item.id) === questionId
    );

    if (!question) return;

    const buttons = questionList.querySelectorAll(
      `[data-vote="${questionId}"]`
    );

    buttons.forEach(button => {
      button.disabled = true;
    });

    try {

      const result = await API.vote(questionId, voteValue);

      if (result.status !== "success") {
        throw new Error(result.message || "Vote failed.");
      }

      question.score = Number(result.score);

      if (state.sort === "trending") {
        renderQuestions();
      } else {
        const scoreElement = document.getElementById(
          `vote-count-${questionId}`
        );

        if (scoreElement) {
          scoreElement.textContent = question.score;
        }
      }

    } catch (error) {

      alert(error.message || "Could not save your vote.");

    } finally {

      const currentButtons = questionList.querySelectorAll(
        `[data-vote="${questionId}"]`
      );

      currentButtons.forEach(button => {
        button.disabled = false;
      });
    }

  });

  // =====================================
  // BOOKMARKS
  // =====================================

  questionList.addEventListener("click", async (event) => {

    const bookmarkButton = event.target.closest("[data-bookmark]");

    if (!bookmarkButton) return;

    const questionId = Number(bookmarkButton.dataset.bookmark);

    if (!questionId) return;

    bookmarkButton.disabled = true;

    try {

      const result = await API.bookmark(questionId);

      if (result.status !== "success") {
        throw new Error(
          result.message || "Bookmark operation failed."
        );
      }

      if (result.bookmarked) {
        savedBookmarkIds.add(questionId);
      } else {
        savedBookmarkIds.delete(questionId);
      }

      const isBookmarked = savedBookmarkIds.has(questionId);

      bookmarkButton.innerHTML = `
        <i class="bi ${
          isBookmarked
            ? "bi-bookmark-check-fill"
            : "bi-bookmark-plus"
        }"></i>
      `;

      bookmarkButton.title = isBookmarked
        ? "Remove bookmark"
        : "Bookmark";

      bookmarkButton.setAttribute(
        "aria-label",
        isBookmarked ? "Remove bookmark" : "Bookmark"
      );

      bookmarkButton.setAttribute(
        "aria-pressed",
        String(isBookmarked)
      );

    } catch (error) {

      alert(error.message || "Could not save bookmark.");

    } finally {

      bookmarkButton.disabled = false;
    }

  });

  // =====================================
  // SORT BUTTONS
  // =====================================

  document.querySelectorAll("[data-sort]").forEach(button => {

    button.addEventListener("click", () => {

      document.querySelectorAll("[data-sort]").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      state.sort = button.dataset.sort;

      renderQuestions();
      updateURL();

    });

  });

  // =====================================
  // LANGUAGE BUTTONS
  // =====================================

  document.querySelectorAll("[data-language]").forEach(button => {

    button.addEventListener("click", () => {

      document.querySelectorAll("[data-language]").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      state.language = button.dataset.language;

      renderQuestions();
      updateURL();

    });

  });

  // =====================================
  // INITIALIZE
  // =====================================

  document.querySelectorAll("[data-sort]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.sort === state.sort
    );
  });

  document.querySelectorAll("[data-language]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.language === state.language
    );
  });

  await Promise.all([
    loadQuestions(),
    loadBookmarks(),
    loadTags(),
    loadStats()
  ]);

});