# Backend MVC

- `Models/`: PDO queries and persistence only.
- `Controllers/`: request validation, authorization and response orchestration.
- `Core/`: shared response/database/controller primitives.
- `Views/`: explanation of the existing HTML views retained at the project root.
- `../api/`: thin compatibility entry points used by `assets/js/api.js`.

The original procedural API files are preserved under `backend/legacy-api/` for reference. They are not used by the MVC endpoints, except the existing verification and profile-image upload workflows which remain compatibility endpoints pending a separate UI integration review.
