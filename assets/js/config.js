(() => {
    const scriptUrl = document.currentScript && document.currentScript.src
        ? document.currentScript.src
        : new URL("assets/js/config.js", window.location.href).href;
    const apiPath = new URL("../../backend/api", scriptUrl).pathname.replace(/\/+$/, "");

    window.CODEBRIDGE_CONFIG = {
        API_BASE_URL: apiPath,
        DEMO_MODE: false
    };

    // Cookie-based session authentication + double-submit CSRF token.
    const nativeFetch = window.fetch.bind(window);
    const publicPages = /\/(login|register|verify)\.html$/i.test(window.location.pathname);

    function readCsrfCookie() {
        const match = document.cookie.match(/(?:^|; )cb_csrf=([a-f0-9]{64})/i);
        return match ? decodeURIComponent(match[1]) : "";
    }

    window.fetch = async (url, options = {}) => {
        const method = String(options.method || "GET").toUpperCase();
        const requestUrl = typeof url === "string" ? url : url.url;

        if (method === "GET" && requestUrl.includes("/csrf.php")) {
            return nativeFetch(url, { ...options, credentials: "include" });
        }

        if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
            let token = readCsrfCookie();
            if (!token) {
                await nativeFetch(`${apiPath}/csrf.php`, { credentials: "include" });
                token = readCsrfCookie();
            }
            const headers = new Headers(options.headers || {});
            headers.set("X-CSRF-Token", token);
            options = { ...options, headers };
        }

        const response = await nativeFetch(url, { ...options, credentials: "include" });
        if (response.status === 401 && !publicPages) {
            localStorage.removeItem("cb-demo-user");
            window.location.replace("login.html");
        }
        return response;
    };
})();
