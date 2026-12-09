# WasteLoop

WasteLoop is a MERN course project for requesting waste pickups, tracking their progress, locating recycling centers, and earning recycling points. The React app retains the original WasteLoop design and assets.

## Run locally

Use Node.js 22.12+ and either a local MongoDB server or a MongoDB Atlas database. With Atlas, create a database user and allow your development machine to connect to the cluster. MongoDB Compass can connect with the same URI.

1. Copy `.env.example` to `.env`. Set `MONGODB_URI` and enter a unique secret of at least 32 characters in `JWT_SECRET`. Generate one with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
2. Run `npm ci`, `npm run build`, and `npm start`.
3. Open `http://localhost:3000`. Register a citizen account, request a pickup, and use the Dashboard or Track Request page to view its status.

For live development, run `npm run dev` and `npm run client` in separate terminals, then open `http://localhost:5173`. Vite proxies API and Socket.IO requests to the backend. Use the same hostname consistently for cookies. For another origin, set `CLIENT_ORIGIN` and configure `VITE_API_ORIGIN` if the frontend calls the API directly. Cookie sessions support same-site hosting and credentialed requests.

For a collector demo, register a second account, then run `node --env-file=.env server/promote.js collector@example.test`. Sign in as the collector in a separate browser profile to advance a pickup through Collector Assigned, In Progress, and Completed. Owner dashboards and tracking pages update without manual reload. The public leaderboard shows completed-pickup points, first names, and cities.

Citizen accounts can edit or cancel their own pending pickups. A pickup can include one JPEG, PNG, or WebP photo up to 5 MB. The server validates and re-encodes the photo, and access follows the pickup's permissions. Contact submissions are saved to MongoDB. The original browser-only demo records are not imported into real accounts. The old pages and scripts remain in the repository for the original JavaScript labs.

Track Request shows live status updates from collectors and includes an OpenStreetMap route simulation using fixed waypoints in Ludhiana. Completed pickups have printable recycling certificates. The Waste Guide supports item search, and the homepage and citizen dashboard summarize estimated impact from completed pickups. Signed-in citizens can submit and follow grievances. Collectors move those cases through Submitted, Under Review, Assigned, and Resolved.

Book a pickup for today or any future date in India Standard Time. The browser limits the date picker and the API checks the date before saving a new or edited booking.

## Verify and test

- `npm run lint` checks Node JavaScript syntax. `npm test` covers input validation and workflow rules. `npm run build` checks and bundles the React client.
- `node --env-file=.env scripts/integration.js` verifies the API, persistence, ownership, uploads, and Socket.IO against MongoDB. It provisions and removes its own randomly named test database. Use a MongoDB instance with permissions to create and drop an isolated database.
- Import [the OpenAPI file](docs/openapi.json) into Postman. With its cookie jar enabled, register or log in, then call the protected pickup routes. For multipart requests, set the `photo` field to File.
- `cd classifier` and run `python -m unittest test_model.py` to check the classifier.

## CHO coverage

| Topics | WasteLoop implementation |
| --- | --- |
| JavaScript and React | Existing DOM and browser-storage labs, build with Vite, reusable JSX components, controlled forms, Context, React Router, Axios, Tailwind utilities, loading states, and responsive styling |
| Node and Express | Native HTTP server, async filesystem reads, middleware, strict validation, centralized errors, and REST endpoints |
| Database and authentication | MongoDB or Atlas, Mongoose schemas and indexes, pickup CRUD, JWT in an HttpOnly cookie, bcrypt password hashing, and citizen/collector permissions |
| Advanced backend | Socket.IO request updates, EJS pickup receipts, optional Redis directory caching, pagination and filters, rate limits, request IDs, and OpenAPI/Postman |
| AI model serving | Versioned FastAPI text classifier for optional waste category suggestions, health and metrics endpoints, Docker and Kubernetes examples |

## Optional services and deployment

The app works with just MongoDB and Node. Set `REDIS_URL` to enable shared caching for the recycling directory. To run the classifier without Docker, install `classifier/requirements.txt`, start `uvicorn app:app --port 8000` from `classifier/`, and set `CLASSIFIER_URL=http://127.0.0.1:8000`. The model uses a small course-demo vocabulary and returns suggestions for citizens to confirm. The service exposes `/health`, `/predict`, and `/metrics`.

For the full local stack, add a `JWT_SECRET`, `MONGO_USER`, and an alphanumeric `MONGO_PASSWORD` to the Compose `.env`, then run `docker compose up --build`. The app is exposed on `127.0.0.1:3000`, while the classifier, Redis, and MongoDB stay on the Compose network.

For Kubernetes, build and publish the app and classifier images, update the corresponding image references in `deploy/kubernetes.yaml`, and create the `wasteloop-config` Secret with `MONGODB_URI`, `JWT_SECRET`, and optionally `REDIS_URL`. Apply the manifests, then use a TLS ingress for production traffic and set `COOKIE_SECURE=true`. Set `TRUST_PROXY_HOPS` according to the ingress topology. The deployment runs one app replica, which keeps Socket.IO room delivery on a single server.
