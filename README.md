# Task API

A small REST API for managing tasks, built with Node.js and Express. Tasks are
stored in an in-memory array and reset to the three sample tasks whenever the
server restarts. There is no database or file persistence.

## Requirements

- Node.js 18 or newer
- npm

## Setup and run

From the project directory:

```bash
npm install
npm start
```

The API listens at `http://localhost:3000`. Interactive Swagger UI is available
at <http://localhost:3000/docs/>.

To run the automated tests:

```bash
npm test
```

## Task schema

| Field | Type | Rules |
|---|---|---|
| `id` | integer | Automatically assigned and incremented |
| `title` | string | Required and non-empty |
| `done` | boolean | Defaults to `false` |

The API starts with these tasks:

```json
[
  { "id": 1, "title": "Buy groceries", "done": false },
  { "id": 2, "title": "Walk the dog", "done": true },
  { "id": 3, "title": "Read a book", "done": false }
]
```

## API endpoints

| Method | Path | Success | Description |
|---|---|---:|---|
| `GET` | `/` | `200` | API name, version, and resource list |
| `GET` | `/health` | `200` | Health status |
| `GET` | `/tasks` | `200` | List all tasks |
| `GET` | `/tasks/{id}` | `200` | Get a task; `404` if not found |
| `POST` | `/tasks` | `201` | Create a task; `400` for invalid input |
| `PUT` | `/tasks/{id}` | `200` | Update title and/or done; `400` for invalid input; `404` if not found |
| `DELETE` | `/tasks/{id}` | `204` | Delete a task; `404` if not found |

### Request bodies

Create a task:

```json
{ "title": "Buy milk" }
```

Update either or both supported fields:

```json
{ "title": "Buy oat milk", "done": true }
```

An update body must contain `title`, `done`, or both. Titles must be non-empty
strings, and `done` must be a boolean.

## Example requests and responses

Check the health endpoint:

```console
> curl.exe -i http://localhost:3000/health
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"status":"ok"}
```

Create a task:

```console
> curl.exe -i -X POST http://localhost:3000/tasks -H "Content-Type: application/json" -d '{"title":"Buy milk"}'
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8

{"id":4,"title":"Buy milk","done":false}
```

Validation error:

```console
> curl.exe -i -X POST http://localhost:3000/tasks -H "Content-Type: application/json" -d '{"title":"   "}'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":"title is required and cannot be empty"}
```

Not found:

```console
> curl.exe -i http://localhost:3000/tasks/99
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8

{"error":"Task 99 not found"}
```

## Swagger UI screenshot

Add a screenshot of the running Swagger UI here:

![Swagger UI screenshot placeholder](docs/swagger-ui-screenshot.png)

## In-memory data note

This project is intentionally ephemeral: creating, updating, or deleting tasks
changes only the current Node.js process. Restarting the server restores the
three sample tasks.
