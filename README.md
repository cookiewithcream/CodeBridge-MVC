# CodeBridge

A bilingual Arabic/English developer Q&A platform.

## Start locally
See `BACKEND_HANDOFF.md` for the XAMPP setup, database import, MVC structure, API endpoints, and session/CSRF notes.

The fresh-install database is `database/setup_all.sql`. It creates `codebridge_qna` separately and leaves any existing `codebridge` database untouched.

## Live demo (GitHub Pages)
The site runs on GitHub Pages in **demo mode**: `assets/js/demo-backend.js` replaces the PHP/MySQL API with a mock that stores data in the visitor's browser (localStorage). Demo login: `demo@codebridge.dev` / `Demo1234`, or register a new account. On a real PHP server the demo script does nothing and the real backend is used (add `?demo=1` to a page to force demo mode, `?demo=0` to turn it off).
