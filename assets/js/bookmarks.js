document.addEventListener("DOMContentLoaded", async () => {

  const container = document.getElementById("bookmarks-list");
  const countElement = document.getElementById("bookmark-count");

  if (!container) return;

  let bookmarks = [];

  // =====================================
  // RENDER EMPTY STATE
  // =====================================

  function renderEmpty() {

    container.innerHTML = `
      <div class="panel empty-state">

        <i class="bi bi-bookmark fs-1"></i>

        <h5 class="mt-3">
          No bookmarks yet
        </h5>

        <p>
          Save interesting questions and
          they will appear here.
        </p>

        <a href="index.html" class="btn btn-accent">
          Explore questions
        </a>

      </div>
    `;

    if (countElement) {
      countElement.textContent = "0 saved questions";
    }
  }

  // =====================================
  // RENDER BOOKMARKS
  // =====================================

  function renderBookmarks() {

    if (countElement) {
      countElement.textContent =
        `${bookmarks.length} saved question${bookmarks.length === 1 ? "" : "s"}`;
    }

    if (bookmarks.length === 0) {
      renderEmpty();
      return;
    }

    container.innerHTML = bookmarks.map(question => {

      const id = Number(question.id);
      const score = Number(question.score || 0);
      const answerCount = Number(question.answer_count || 0);

      return `
        <article class="question-card">

          <div class="vote-column">

            <span class="vote-count">
              ${score}
            </span>

            <span class="vote-label">
              votes
            </span>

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
                class="vote-btn"
                data-remove-bookmark="${id}"
                title="Remove bookmark"
                aria-label="Remove bookmark"
              >
                <i class="bi bi-bookmark-check-fill"></i>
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

    }).join("");
  }

  // =====================================
  // LOAD BOOKMARKS
  // =====================================

  async function loadBookmarks() {

    container.innerHTML = `
      <div class="panel empty-state">
        Loading bookmarks...
      </div>
    `;

    try {

      const response = await API.getBookmarks();

      bookmarks = Array.isArray(response.bookmarks)
        ? response.bookmarks
        : Array.isArray(response.data)
          ? response.data
          : [];

      renderBookmarks();

    } catch (error) {

      console.error("Bookmarks error:", error);

      if (countElement) {
        countElement.textContent = "Could not load bookmarks";
      }

      container.innerHTML = `
        <div class="alert alert-warning">
          ${escapeHTML(error.message || "Could not load bookmarks.")}
        </div>
      `;
    }
  }

  // =====================================
  // REMOVE BOOKMARK
  // =====================================

  container.addEventListener("click", async (event) => {

    const button = event.target.closest("[data-remove-bookmark]");

    if (!button) return;

    const questionId = Number(button.dataset.removeBookmark);

    if (!questionId) return;

    button.disabled = true;

    try {

      const response = await API.bookmark(questionId);

      if (response.status !== "success") {
        throw new Error(response.message || "Could not remove bookmark.");
      }

      if (response.bookmarked === false) {

        bookmarks = bookmarks.filter(
          question => Number(question.id) !== questionId
        );

        renderBookmarks();

      } else {

        await loadBookmarks();
      }

    } catch (error) {

      alert(error.message || "Could not remove bookmark.");
      button.disabled = false;
    }
  });

  // =====================================
  // INITIALIZE
  // =====================================

  await loadBookmarks();

});