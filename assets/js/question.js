document.addEventListener("DOMContentLoaded", async () => {

  const questionContainer = document.getElementById("question-detail");
  const answerList = document.getElementById("answer-list");
  const answerForm = document.getElementById("answer-form");
  const messageContainer = document.getElementById("form-message");

  if (!questionContainer || !answerList) return;

  const params = new URLSearchParams(window.location.search);
  const questionId = params.get("id");

  function escapeHTML(value) {
    const div = document.createElement("div");
    div.textContent = String(value ?? "");
    return div.innerHTML;
  }

  function showMessage(message, type = "danger") {
    messageContainer.innerHTML = `
      <div class="alert alert-${type}">
        ${escapeHTML(message)}
      </div>
    `;
  }

  // Display question
  function renderQuestion(question) {
    questionContainer.innerHTML = `
      <article class="panel question-detail-card">

        <div class="d-flex justify-content-between align-items-center mb-3">
          <span class="badge bg-light text-dark">
            ${escapeHTML(question.language)}
          </span>

          <small class="text-secondary">
            ${question.created_at
              ? new Date(question.created_at).toLocaleDateString()
              : ""}
          </small>
        </div>

        <h1>${escapeHTML(question.title)}</h1>

        <div class="question-detail-body">
          ${escapeHTML(question.body)}
        </div>

        <div class="question-meta mt-4">
          <strong>
            <i class="bi bi-person-circle"></i>
            ${escapeHTML(question.full_name || "Community member")}
          </strong>
        </div>

      </article>
    `;
  }

  // Display answers
  function renderAnswers(answers) {
    if (!answers.length) {
      answerList.innerHTML = `
        <div class="panel empty-state">
          <i class="bi bi-chat-dots fs-1"></i>
          <h5 class="mt-3">No comments yet</h5>
          <p>Be the first to help this developer!</p>
        </div>
      `;
      return;
    }

    answerList.innerHTML = answers.map(answer => `
      <article class="panel answer-card mb-3">

        <div class="answer-content">
          <p>${escapeHTML(answer.body)}</p>
        </div>

        <div class="answer-meta text-secondary small">
          <strong>
            <i class="bi bi-person-circle"></i>
            ${escapeHTML(answer.full_name || "Community member")}
          </strong>

          <span class="ms-2">
            ${answer.created_at
              ? new Date(answer.created_at).toLocaleDateString()
              : ""}
          </span>
        </div>

      </article>
    `).join("");
  }

  // Load question and answers
  async function loadQuestion() {
    try {
      const [questionResult, answersResult] = await Promise.all([
        API.getQuestion(questionId),
        API.getAnswers(questionId)
      ]);

      if (!questionResult.question) {
        throw new Error("Question not found.");
      }

      const answers = Array.isArray(answersResult.answers)
        ? answersResult.answers
        : [];

      renderQuestion(questionResult.question);
      renderAnswers(answers);

    } catch (error) {
      questionContainer.innerHTML = `
        <div class="alert alert-warning">
          ${escapeHTML(error.message)}
        </div>
      `;
    }
  }

  // Submit answer
  if (answerForm) {
    answerForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const textarea = document.getElementById("answer-body");
      const button = answerForm.querySelector('button[type="submit"]');

      const body = textarea.value.trim();

      if (body.length < 5) {
        showMessage("Please write at least 5 characters.");
        return;
      }

      const originalText = button.innerHTML;

      try {
        button.disabled = true;
        button.textContent = "Posting...";

        await API.createAnswer(questionId, { body });

        showMessage("Your comment was posted!", "success");

        answerForm.reset();

        await loadQuestion();

      } catch (error) {
        showMessage(error.message || "Could not post your comment.");

      } finally {
        button.disabled = false;
        button.innerHTML = originalText;
      }
    });
  }

  // Validate question ID
  if (!questionId) {
    questionContainer.innerHTML = `
      <div class="alert alert-warning">
        No question ID was provided.
      </div>
    `;
    return;
  }

  await loadQuestion();

  if (location.hash === "#answer-form") {
    answerForm?.scrollIntoView({ block: "center" });
    document.getElementById("answer-body")?.focus();
  }

});