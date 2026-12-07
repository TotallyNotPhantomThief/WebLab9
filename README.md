200 list with a combination of at least two query parameters

HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 85
ETag: W/"55-dZb4oj73PnFRq3EK4p/iqiP9B0c"
Date: Tue, 24 Nov 2026 15:44:38 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Genre must be one of : Fantasy,Fiction,DNon-Fiction,History,Science,Other"}

200: tek kitap
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 115
ETag: W/"73-jLFD9HzMkHi9mAhVJTJW3Qy4dsE"
Date: Tue, 24 Nov 2026 15:44:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Lord of the Rings","author":"J.R.R. Tolkien","year":1954,"genre":"Fantasy","read":true,"rating":5}
400 for an invalid body
HTTP/1.1 500 Internal Server Error
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 30
ETag: W/"1e-DAdkm4xK19ISTDqj5X0ReHrnZtk"
Date: Tue, 24 Nov 2026 15:45:47 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Somting went wrong"}

400 for a repeated query parameter
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 36
ETag: W/"24-o/V+dBqlrS419S6MubtLJjSUfy0"
Date: Tue, 24 Nov 2026 15:47:23 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"query cannot be repeated"}

404 for a missing book
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 32
ETag: W/"20-zIygzS3Hdi5lOqg1qB/BNPo2FH8"
Date: Tue, 24 Nov 2026 15:48:24 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"No book with that id"}

204 for a delete

HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 34
ETag: W/"22-tiyyouwlttmxazg+E1SHUAPSvTE"
Date: Tue, 24 Nov 2026 15:49:50 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"No book like that here"}

followed by a 404 for the same delete repeated




README: Reasoning Questions


























4.
Put is better used where chaning the whole item instead of little things where Patch is better used for little change.







6.
If the page were opened directly from disk, its origin would be file://, so a
relative URL like /api/books would resolve to file:///api/books, which does not
exist, and nothing would reach the API.


7.
It got reseted.



Self search:

URLSEARCHPARAMS:
it makes it easy to handle url query strings.
LOCALCOMPARE:
compares to strings and sorts them with handling language conventions.

204 NO CONTENT:
using res.status(204).end()








---------------------------------------------------------------------------------------------------------------------------------------------------
## How to run
1. `docker compose up -d`
2. Server: `cd server`, copy `.env.example` to `.env` and fill in the values
   (JWT_SECRET needs at least 32 characters), `npm install`, `npm run seed`, `npm run dev`
3. Client: `cd client`, copy `.env.example` to `.env`, `npm install`, `npm run dev`
4. Seed accounts: alice@example.com, bob@example.com (users) and admin@example.com (administrator);
   the password is the SEED_PASSWORD from `server/.env`. `npm run seed-admin` creates an administrator
   from ADMIN_EMAIL and ADMIN_PASSWORD.



## Design notes
**Why 72 bytes.** bcrypt only uses the first 72 bytes of a password, the rest is silently ignored.
Rejecting longer passwords avoids two different passwords being accepted as the same one. It is
counted in bytes, not characters, because some characters take several bytes.

**Middleware order.** `requestLogger` is first so that every request is logged, including preflight
and failed ones (it never logs the body or the Authorization header). `cors` and `express.json()` come
before `requireAuth`, because the browser's preflight request carries no token and would otherwise get
a 401. The public routes (register, login) are registered before `requireAuth`, which is applied to
path prefixes (`/api/books`, `/api/authors`, `/api/stats`, `/api/me`), so a route added later under one of
them is protected automatically. `requireRole` must run after `requireAuth` because it needs `req.user`,
and before `validateID` so that a user who may not do the action learns nothing else. The `/api` 404
fallback and the four-parameter error middleware come last.




### 1.Order

A preflight carries no Authorization header, so requireAuth answered
401 without any CORS headers, and the browser never sent the real request. That is why cors and
express.json() must come before requireAuth.

