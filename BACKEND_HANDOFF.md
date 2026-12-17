# CodeBridge – Frontend / MVC Backend Handoff

## Project scope
CodeBridge is a bilingual Arabic/English developer Q&A platform. Existing root HTML pages remain the View layer. They call the PHP API using `assets/js/api.js`.

## Local setup
1. Put the project folder under `xampp/htdocs`.
2. Start Apache and MySQL in XAMPP.
3. Open phpMyAdmin and import `database/setup_all.sql` (creates a separate `codebridge_qna` database; does not modify the previous `codebridge` database).
4. Check `backend/config/database.php`. Default local credentials: host `127.0.0.1`, database `codebridge_qna`, user `root`, blank password. For custom credentials, copy `backend/config/local.example.php` to `backend/config/local.php` and edit it.
5. Open `http://localhost/<project-folder>/backend/` to check the PHP/database connection.
6. Open `http://localhost/<project-folder>/index.html`.

## MVC layout
- Views: root HTML pages and `assets/`.
- Controllers: `backend/app/Controllers/`.
- Models: `backend/app/Models/`.
- Core: `backend/app/Core/`.
- API compatibility endpoints: `backend/api/`.
- Old procedural endpoints are preserved for reference under `backend/legacy-api/`; they are not the main MVC endpoints. Email verification and profile image upload remain compatibility endpoints.

## Session and CSRF
- Cookie-based PHP session (`CODEBRIDGESESSID`, HttpOnly, SameSite=Lax).
- Server-side authenticated user ID and role.
- Session ID regenerated on successful login/registration pending verification.
- 30-minute inactivity timeout.
- CSRF token stored in the session and mirrored in the readable `cb_csrf` cookie; mutating requests send `X-CSRF-Token`.
- Logout clears the session and cookies.
- Do not use localStorage as the source of authentication truth. The existing `cb-demo-user` value is only a frontend display marker; server-side authorization uses the PHP session.

## API endpoints used by the frontend
- `POST register.php`, `POST login.php`, `POST logout.php`, `POST verify.php`
- `GET/POST questions.php`, `GET question.php?id=...`
- `GET/POST answers.php`
- `POST vote.php`
- `GET/POST bookmarks.php`
- `GET tags.php`, `GET stats.php`, `GET members.php`
- `GET notifications.php`, `POST notifications.php`
- `GET me.php`, `POST update-profile.php`
- `POST upload-profile-image.php`
- `GET user-activity.php?user_id=...`
- `GET csrf.php`

## Notes
- `database/setup_all.sql` is the authoritative fresh-install schema.
- Keep credentials in `backend/config/local.php` (not committed).
- Run on the same origin through Apache. Do not use `file://`.
