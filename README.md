# PulseDesk — Support Ticket Management System

PulseDesk is a full-stack Support Ticket Management System built with **HTML, CSS, Vanilla JavaScript**, and a **Node.js** REST API. It provides a modern dark navy & blue operations dashboard for tracking, filtering, creating, updating, and resolving support tickets in real time.

## Features

- **Live Dashboard Metrics (`GET /summary`):** Displays Total, Open, Pending / In Progress, and Closed ticket counts alongside an Unresolved High-Priority alert strip.
- **Ticket Management Table:** View all support tickets with ID, title, description preview, category, priority badge, status badge, assigned team, and row actions.
- **Full Ticket CRUD:**
  - **Create** new tickets (`POST /tickets`) with validation for title, category, assigned team, priority, status, and description.
  - **View** live ticket details (`GET /tickets/:id`) with quick inline status updates (`PATCH /tickets/:id`).
  - **Edit** ticket fields (`PUT /tickets/:id`).
  - **Delete** tickets (`DELETE /tickets/:id`) with a confirmation modal.
- **Server-Side Filtering & Client-Side Search:** Filter by status (`open`, `in-progress`, `closed`), priority (`low`, `medium`, `high`), and category via API query parameters, combined with instant text search across ID, title, description, category, and assignee.
- **Responsive Dark Navy UI:** Collapsible sidebar navigation for desktop, tablet, and mobile screens, toast notifications, and clear API offline/error handling.

## Technologies Used

- **Frontend:** HTML5, CSS3 (Custom Properties, Flexbox, Grid), Vanilla JavaScript (`Fetch API`)
- **Backend:** Node.js (built-in `http` module, zero external dependencies, CORS-enabled)

## Project Structure

```text
.
├── .gitignore
├── README.md
├── frontend/
│   ├── index.html          # Dashboard layout & modals
│   ├── style.css           # Dark navy & blue responsive styling
│   └── script.js           # REST API integration & UI state management
└── support-ticket-api/
    └── support-ticket-api/
        ├── README.md       # Detailed API endpoint documentation
        └── server.js       # Node.js HTTP REST API (port 3000)
```

## Setup & Running Locally

### 1. Start the Node.js Backend API

Requires **Node.js** installed on your machine.

```bash
cd support-ticket-api/support-ticket-api
node server.js
```

The API server runs at `http://localhost:3000` with in-memory storage preloaded with 3 sample tickets.

### 2. Start the Frontend

In a separate terminal, serve the `frontend/` directory over HTTP (for example using Python or `npx serve`):

```bash
cd frontend
python -m http.server 5500
```

Or with Node.js:

```bash
cd frontend
npx serve -l 5500 .
```

Then open `http://localhost:5500` in your browser. The sidebar status indicator will show **API Connected** when communicating with `http://localhost:3000`.

## API Endpoints Overview

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| `GET` | `/summary` | Dashboard ticket counts and unresolved high-priority list |
| `GET` | `/tickets` | List tickets (optional `?status=`, `?priority=`, `?category=`) |
| `GET` | `/tickets/:id` | Get a single ticket by ID |
| `POST` | `/tickets` | Create a new ticket |
| `PUT` | `/tickets/:id` | Replace all editable fields of a ticket |
| `PATCH` | `/tickets/:id` | Partially update selected ticket fields |
| `DELETE` | `/tickets/:id` | Delete a ticket by ID |

For full request/response examples, see [the API documentation](support-ticket-api/support-ticket-api/README.md).
