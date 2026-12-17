document.addEventListener("DOMContentLoaded", async () => {
    const page = document.body.dataset.page;

    // =====================================
    // NOTIFICATIONS PAGE
    // =====================================

    if (page === "notifications") {
        const notificationList =
            document.getElementById("notification-list");

        const notificationMessage =
            document.getElementById("notification-message");

        const markAllButton =
            document.getElementById("mark-all-read");

        function showNotificationError(message) {
            if (!notificationMessage) return;

            notificationMessage.textContent = message;
            notificationMessage.style.display = "block";
        }

        async function loadNotifications() {
            try {
                const response = await API.getNotifications();

                const notifications = Array.isArray(response.notifications)
                    ? response.notifications
                    : [];

                if (!notificationList) return;

                notificationList.innerHTML = "";

                if (notifications.length === 0) {
                    const empty = document.createElement("div");
                    empty.className = "notification-empty";
                    empty.textContent = "No notifications yet.";
                    notificationList.appendChild(empty);
                } else {
                    notifications.forEach(notification => {
                        const isUnread =
                            Number(notification.is_read) === 0;

                        const item = document.createElement("article");
                        item.className = "notification-item";

                        if (isUnread) {
                            item.classList.add("unread");
                        }

                        const content = document.createElement("div");
                        content.className = "notification-content";

                        const actor = document.createElement("strong");
                        actor.textContent =
                            notification.actor_name || "Someone";

                        const message = document.createElement("span");
                        message.textContent =
                            " " + (notification.message || "New notification");

                        content.append(actor, message);
                        item.appendChild(content);

                        if (notification.created_at) {
                            const date = document.createElement("small");
                            date.className = "notification-date";

                            date.textContent = new Date(
                                notification.created_at
                            ).toLocaleString();

                            item.appendChild(date);
                        }

                        if (isUnread) {
                            const button = document.createElement("button");

                            button.type = "button";
                            button.className = "notification-read-btn";
                            button.innerHTML =
                                '<i class="bi bi-check2"></i> Mark as read';

                            button.addEventListener("click", async () => {
                                button.disabled = true;

                                try {
                                    await API.markNotificationRead(
                                        notification.id
                                    );

                                    await loadNotifications();

                                } catch (error) {
                                    button.disabled = false;
                                    showNotificationError(error.message);
                                }
                            });

                            item.appendChild(button);
                        }

                        notificationList.appendChild(item);
                    });
                }

                if (markAllButton) {
                    markAllButton.style.display =
                        notifications.some(item =>
                            Number(item.is_read) === 0
                        ) ? "inline-flex" : "none";
                }

                if (notificationMessage) {
                    notificationMessage.style.display = "none";
                    notificationMessage.textContent = "";
                }

            } catch (error) {
                showNotificationError(
                    error.message || "Could not load notifications."
                );
            }
        }

        if (markAllButton) {
            markAllButton.addEventListener("click", async () => {
                markAllButton.disabled = true;

                try {
                    await API.markAllNotificationsRead();
                    await loadNotifications();

                } catch (error) {
                    showNotificationError(error.message);

                } finally {
                    markAllButton.disabled = false;
                }
            });
        }

        await loadNotifications();
        return;
    }

    // =====================================
    // PROFILE PAGE
    // =====================================

    if (page === "profile") {
        const form = document.getElementById("profile-form");
        const fullName = document.getElementById("full-name");
        const bio = document.getElementById("bio");
        const counter = document.getElementById("bio-counter");
        const message = document.getElementById("form-message");

        const nameHeading = document.getElementById("profile-name");
        const roleText = document.getElementById("profile-role");

        // Profile image elements
        const imageInput =
            document.getElementById("profile-image-input");

        const uploadImageButton =
            document.getElementById("upload-profile-image");

        const profileImage =
            document.getElementById("profile-avatar-image");

        const profileIcon =
            document.getElementById("profile-avatar-icon");

        const imageMessage =
            document.getElementById("profile-image-message");

        let selectedImage = null;
        let previewUrl = null;

        function showMessage(text, type = "danger") {
            if (!message) return;

            message.innerHTML = "";

            const alert = document.createElement("div");
            alert.className = `alert alert-${type}`;
            alert.textContent = text;

            message.appendChild(alert);
        }

        function showImageMessage(text, type = "danger") {
            if (!imageMessage) return;

            imageMessage.textContent = text;
            imageMessage.className = `small mt-2 text-${type}`;
        }

        function displayProfileImage(src) {
            if (!profileImage || !profileIcon || !src) return;

            profileImage.src = src;
            profileImage.style.display = "block";
            profileIcon.style.display = "none";
        }

        function updateCounter() {
            if (bio && counter) {
                counter.textContent = `${bio.value.length} / 500`;
            }
        }

        if (bio) {
            bio.addEventListener("input", updateCounter);
        }

        // Preview selected image
        if (imageInput) {
            imageInput.addEventListener("change", () => {
                const file = imageInput.files?.[0];

                selectedImage = null;

                if (uploadImageButton) {
                    uploadImageButton.disabled = true;
                }

                if (!file) return;

                const allowedTypes = [
                    "image/jpeg",
                    "image/png",
                    "image/webp"
                ];

                if (!allowedTypes.includes(file.type)) {
                    showImageMessage(
                        "Please choose a JPG, PNG, or WEBP image."
                    );

                    imageInput.value = "";
                    return;
                }

                if (file.size > 5 * 1024 * 1024) {
                    showImageMessage(
                        "Image size must not exceed 5 MB."
                    );

                    imageInput.value = "";
                    return;
                }

                selectedImage = file;

                if (previewUrl) {
                    URL.revokeObjectURL(previewUrl);
                }

                previewUrl = URL.createObjectURL(file);
                displayProfileImage(previewUrl);

                if (uploadImageButton) {
                    uploadImageButton.disabled = false;
                }

                showImageMessage("Image ready to upload.", "success");
            });
        }

        // Upload selected image
        if (uploadImageButton) {
            uploadImageButton.addEventListener("click", async () => {
                if (!selectedImage) {
                    showImageMessage("Please choose an image first.");
                    return;
                }

                uploadImageButton.disabled = true;
                uploadImageButton.textContent = "Uploading...";

                try {
                    const result = await API.uploadProfileImage(
                        selectedImage
                    );

                    if (result.status !== "success") {
                        throw new Error(
                            result.message || "Image upload failed."
                        );
                    }

                    if (result.profile_image) {
                        displayProfileImage(
                            /^data:/.test(result.profile_image) ? result.profile_image : result.profile_image + "?t=" + Date.now()
                        );
                    }

                    selectedImage = null;
                    imageInput.value = "";

                    showImageMessage(
                        "Profile picture updated successfully!",
                        "success"
                    );

                } catch (error) {
                    showImageMessage(
                        error.message || "Could not upload image."
                    );

                } finally {
                    uploadImageButton.disabled = !selectedImage;

                    uploadImageButton.innerHTML =
                        '<i class="bi bi-cloud-arrow-up"></i> Upload photo';
                }
            });
        }

        try {
            // Load profile
            const response = await API.getProfile();

            if (response.status !== "success" || !response.user) {
                throw new Error("Could not load profile.");
            }

            const user = response.user;

            if (fullName) {
                fullName.value = user.full_name || "";
            }

            if (nameHeading) {
                nameHeading.textContent =
                    user.full_name || "Developer";
            }

            if (roleText) {
                roleText.textContent =
                    user.role || "Community member";
            }

            if (bio) {
                bio.value = user.bio || "";
                updateCounter();
            }

            // Load saved profile picture
            if (user.profile_image) {
                displayProfileImage(user.profile_image);
            }

            // Save profile
            if (form) {
                form.addEventListener("submit", async event => {
                    event.preventDefault();

                    const updatedName = fullName
                        ? fullName.value.trim()
                        : "";

                    const updatedBio = bio
                        ? bio.value.trim()
                        : "";

                    if (!updatedName) {
                        showMessage("Please enter your name.");
                        return;
                    }

                    try {
                        const result = await API.updateProfile({
                            full_name: updatedName,
                            bio: updatedBio
                        });

                        if (result.status !== "success") {
                            throw new Error(
                                result.message || "Could not save profile."
                            );
                        }

                        if (nameHeading && result.user) {
                            nameHeading.textContent =
                                result.user.full_name;
                        }

                        showMessage(
                            "Profile saved successfully!",
                            "success"
                        );

                    } catch (error) {
                        showMessage(error.message);
                    }
                });
            }

            // =====================================
            // LOAD USER QUESTIONS AND ANSWERS
            // =====================================

            const activity = await API.getUserActivity(user.id);

            console.log("User Activity:", activity);

            const questionsList =
                document.getElementById("profile-questions");

            const answersList =
                document.getElementById("profile-answers");

            const questionsCount =
                document.getElementById("profile-questions-count");

            const answersCount =
                document.getElementById("profile-answers-count");

            const questions = Array.isArray(activity.questions)
                ? activity.questions
                : [];

            const answers = Array.isArray(activity.answers)
                ? activity.answers
                : [];

            if (questionsCount) {
                questionsCount.textContent = questions.length;
            }

            if (answersCount) {
                answersCount.textContent = answers.length;
            }

            if (questionsList) {
                questionsList.innerHTML = "";

                if (questions.length === 0) {
                    questionsList.textContent =
                        "No questions published yet.";

                } else {
                    questions.forEach(question => {
                        const item = document.createElement("div");
                        item.className = "profile-activity-item";

                        const title = document.createElement("a");

                        title.href =
                            `question.html?id=${encodeURIComponent(question.id)}`;

                        title.textContent = question.title;

                        const details = document.createElement("p");

                        details.textContent =
                            `${question.score} votes · ${question.answer_count} answers`;

                        const date = document.createElement("small");

                        date.textContent = new Date(
                            question.created_at
                        ).toLocaleDateString();

                        item.append(title, details, date);
                        questionsList.appendChild(item);
                    });
                }
            }

            if (answersList) {
                answersList.innerHTML = "";

                if (answers.length === 0) {
                    answersList.textContent =
                        "No answers published yet.";

                } else {
                    answers.forEach(answer => {
                        const item = document.createElement("div");
                        item.className = "profile-activity-item";

                        const title = document.createElement("a");

                        title.href =
                            `question.html?id=${encodeURIComponent(answer.question_id)}`;

                        title.textContent =
                            answer.question_title || "View question";

                        const body = document.createElement("p");
                        body.textContent = answer.body;

                        const date = document.createElement("small");

                        date.textContent = new Date(
                            answer.created_at
                        ).toLocaleDateString();

                        item.append(title, body, date);
                        answersList.appendChild(item);
                    });
                }
            }

        } catch (error) {
            showMessage(
                error.message || "Could not load your profile."
            );
        }

        return;
    }
});

