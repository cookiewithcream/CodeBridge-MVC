/* CodeBridge API client
 * Uses the API_BASE_URL configured in config.js and the existing PHP session.
 */
(() => {
  "use strict";

  const config = window.CODEBRIDGE_CONFIG || {};
  const base = String(config.API_BASE_URL || "../backend/api").replace(/\/+$/, "");

  async function request(endpoint, options = {}) {
    const url = `${base}/${endpoint}`;
    const init = {
      method: options.method || "GET",
      credentials: "include",
      headers: { ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...(options.headers || {}) },
      ...options
    };
    if (init.body && typeof init.body !== "string" && !(init.body instanceof FormData)) {
      init.body = JSON.stringify(init.body);
    }
    const response = await fetch(url, init);
    const raw = await response.text();
    let data;
    try { data = raw ? JSON.parse(raw) : {}; }
    catch (_) { throw new Error(`Server returned an invalid response (${response.status}).`); }
    if (!response.ok || data.status === "error") {
      throw new Error(data.message || `Request failed (${response.status}).`);
    }
    return data;
  }

  const query = (params) => {
    const search = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") search.set(key, value);
    });
    const result = search.toString();
    return result ? `?${result}` : "";
  };

  window.API = {
    getQuestions: (params = {}) => request(`questions.php${query(params)}`),
    getQuestion: (id) => request(`question.php${query({ id })}`),
    createQuestion: (data) => request("questions.php", { method: "POST", body: data }),
    getAnswers: (questionId) => request(`answers.php${query({ question_id: questionId })}`),
    createAnswer: (questionId, data = {}) => request("answers.php", {
      method: "POST", body: { ...data, question_id: questionId }
    }),
    getTags: () => request("tags.php"),
    getStats: () => request("stats.php"),
    getBookmarks: () => request("bookmarks.php"),
    bookmark: (questionId) => request("bookmarks.php", {
      method: "POST", body: { question_id: questionId }
    }),
    vote: (questionId, value) => request("vote.php", {
      method: "POST", body: { question_id: questionId, vote_value: value }
    }),
    login: (data) => request("login.php", { method: "POST", body: data }),
    register: (data) => request("register.php", { method: "POST", body: data }),
    getProfile: () => request("me.php"),
    updateProfile: (data) => request("update-profile.php", { method: "POST", body: data }),
    uploadProfileImage: (file) => {
      const form = new FormData();
      form.append("profile_image", file);
      return request("upload-profile-image.php", { method: "POST", body: form });
    },
    getUserActivity: (userId) => request(`user-activity.php${query({ user_id: userId })}`),
    getNotifications: () => request("notifications.php"),
    markNotificationRead: (notificationId) => request("notifications.php", {
      method: "POST", body: { notification_id: notificationId }
    }),
    markAllNotificationsRead: () => request("notifications.php", {
      method: "POST", body: { mark_all_read: true }
    })
  };
})();
