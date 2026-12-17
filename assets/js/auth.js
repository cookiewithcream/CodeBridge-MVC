// =====================================
// CODEBRIDGE AUTHENTICATION
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // HELPER: SHOW MESSAGE
    // =====================================

    function showMessage(message) {

        if (window.UI && typeof UI.message === "function") {

            UI.message("form-message", message);

        } else {

            const box = document.getElementById("form-message");

            if (box) {
                box.textContent = message;
            }

        }

    }

    // =====================================
    // PASSWORD VISIBILITY
    // =====================================

    function setupPasswordToggle(inputId, buttonId) {

        const input = document.getElementById(inputId);
        const button = document.getElementById(buttonId);

        if (!input || !button) return;

        button.addEventListener("click", () => {

            const show = input.type === "password";

            input.type = show ? "text" : "password";

            button.innerHTML = show
                ? '<i class="bi bi-eye-slash"></i>'
                : '<i class="bi bi-eye"></i>';

            button.setAttribute(
                "aria-label",
                show ? "Hide password" : "Show password"
            );

        });

    }

    setupPasswordToggle("password", "togglePassword");

    setupPasswordToggle(
        "confirmPassword",
        "toggleConfirmPassword"
    );

    // =====================================
    // LOGIN
    // =====================================

    const login = document.getElementById("login-form");

    login?.addEventListener("submit", async (e) => {

        e.preventDefault();

        const data = Object.fromEntries(
            new FormData(login)
        );

        const button = document.getElementById("loginButton");

        const original = button?.innerHTML;

        if (!data.email || !data.password) {

            showMessage("Please enter your email and password.");

            return;

        }

        try {

            if (button) {

                button.disabled = true;

                button.innerHTML = `
                    <span>Signing in...</span>
                    <span class="spinner-border spinner-border-sm"></span>
                `;

            }

            const result = await API.login(data);

            if (result.requires_verification) {
                location.href = "verify.html";
                return;
            }

            if (!result.user) {

                throw new Error("Invalid login response from server.");

            }

            localStorage.setItem(
                "cb-demo-user",
                JSON.stringify(result.user)
            );

            location.href = "index.html";

        } catch (err) {

            showMessage(
                err.message || "Login failed."
            );

        } finally {

            if (button) {

                button.disabled = false;

                button.innerHTML = original;

            }

        }

    });

    // =====================================
    // REGISTER
    // =====================================

    const register = document.getElementById("register-form");

    register?.addEventListener("submit", async (e) => {

        e.preventDefault();

        const data = Object.fromEntries(
            new FormData(register)
        );

        const button = document.getElementById("registerButton");

        const original = button?.innerHTML;

        // ---------------------------------
        // VALIDATE PASSWORD
        // ---------------------------------

        if (data.password !== data.confirmPassword) {

            showMessage("Passwords do not match.");

            return;

        }

        if (data.password.length < 8) {

            showMessage(
                "Password must contain at least 8 characters."
            );

            return;

        }

        if (!data.name || !data.email) {

            showMessage(
                "Please enter your full name and email."
            );

            return;

        }

        // ---------------------------------
        // PREPARE DATA FOR PHP
        // ---------------------------------

        data.full_name = data.name;

        delete data.name;

        delete data.confirmPassword;

        try {

            if (button) {

                button.disabled = true;

                button.innerHTML = `
                    <span>Creating account...</span>
                    <span class="spinner-border spinner-border-sm"></span>
                `;

            }

            const result = await API.register(data);

            if (result.requires_verification) {
                location.href = "verify.html";
                return;
            }

            if (!result.user) {

                throw new Error(
                    "Invalid registration response from server."
                );

            }

            // ---------------------------------
            // SAVE USER
            // ---------------------------------

            localStorage.setItem(
                "cb-demo-user",
                JSON.stringify(result.user)
            );

            // ---------------------------------
            // REDIRECT
            // ---------------------------------

            location.href = "index.html";

        } catch (err) {

            showMessage(
                err.message || "Registration failed."
            );

        } finally {

            if (button) {

                button.disabled = false;

                button.innerHTML = original;

            }

        }

    });

});

// =====================================
// قفل زرار Login دقيقة بعد Too many requests
// =====================================
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("login-form");
    const button = form?.querySelector('button[type="submit"]');
    if (!button) return;

    const KEY = "cb-login-lock";
    const original = button.innerHTML;
    let timer = null;

    const secondsLeft = () =>
        Math.ceil((Number(sessionStorage.getItem(KEY) || 0) - Date.now()) / 1000);

    function update() {
        const left = secondsLeft();
        const locked = left > 0;
        button.disabled = locked;
        button.style.filter = locked ? "grayscale(1) brightness(0.6)" : "";
        button.innerHTML = locked ? `Wait ${left}s` : original;
        if (!locked) {
            clearInterval(timer);
            timer = null;
            sessionStorage.removeItem(KEY);
        }
    }

    function start() {
        clearInterval(timer);
        timer = setInterval(update, 250);
        update();
    }

    const realLogin = API.login.bind(API);
    API.login = async (data) => {
        try {
            return await realLogin(data);
        } catch (err) {
            if (/too many/i.test(err.message)) {
                sessionStorage.setItem(KEY, String(Date.now() + 60000));
                setTimeout(start, 0); // بعد ما الكود القديم يرجّع الزرار
            }
            throw err;
        }
    };

    // لو عمل Refresh وهو لسه مقفول
    if (secondsLeft() > 0) start();
});
