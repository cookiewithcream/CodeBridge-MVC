console.log("ASK JS LOADED");
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("ask-form");

  if (!form) return;

  const message = document.createElement("p");
  message.id = "ask-message";
  form.appendChild(message);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');
    const originalText = button ? button.textContent : "";

    const question = {
      title: form.elements.title.value.trim(),
      body: form.elements.body.value.trim(),
      language: form.elements.language.value,
      tags: form.elements.tags.value.trim()
    };

    try {
      if (button) {
        button.disabled = true;
        button.textContent = "Publishing...";
      }

      message.textContent = "Sending question...";

      const result = await API.createQuestion(question);

      message.textContent = "Question published successfully!";
      message.style.color = "green";

      form.reset();

    } catch (error) {
      message.textContent =
        error.message || "Failed to publish question. Please log in and try again.";
      message.style.color = "red";

    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = originalText;
      }
    }
  });
});