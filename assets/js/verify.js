document.addEventListener("DOMContentLoaded", () => {
    const box = document.getElementById("form-message");
    const base = window.CODEBRIDGE_CONFIG.API_BASE_URL;

    const demo = document.createElement("div");
    demo.className = "alert alert-info";
    box.before(demo);

    function showCode() {
        const found = document.cookie.match(/demo_code=(\d{6})/);
        demo.textContent = found ? `Demo code: ${found[1]}` : "Press: Send the code again";
    }
    showCode();

    async function send(body) {
        box.textContent = "Please wait...";
        try {
            const res = await fetch(`${base}/verify.php`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body)
            });
            const data = await res.json();
            box.textContent = data.message;
            showCode();
            if (data.user) {
                localStorage.setItem("cb-demo-user", JSON.stringify(data.user));
                document.cookie = "demo_code=; Max-Age=0; path=/";
                location.href = "index.html";
            }
        } catch (e) {
            box.textContent = "Cannot connect to the server.";
        }
    }

    document.getElementById("verify-form").addEventListener("submit", (e) => {
        e.preventDefault();
        send({ code: document.getElementById("code").value });
    });
    document.getElementById("resend").addEventListener("click", () => send({ resend: true }));
});
