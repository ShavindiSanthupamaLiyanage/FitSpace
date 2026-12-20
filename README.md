# FitSpace

FitSpace is a fitness class booking web app. Members can browse and filter classes, book spots and manage their bookings. Admins can create, edit and delete classes. It is a front-end only project built with React, TypeScript and Vite. All data comes from static JSON files, and a small service layer simulates a back end.

**Deployed application:** `TODO: add the deployed URL here (e.g. https://<username>.github.io/<repo>/)`

## Table of contents

1. [Tech stack](#tech-stack)
2. [Setup and installation](#setup-and-installation)
3. [Running the application](#running-the-application)
4. [Demo accounts](#demo-accounts)
5. [Implemented features](#implemented-features)
6. [Screenshots](#screenshots)
7. [JSON data structure](#json-data-structure)
8. [Project structure](#project-structure)
9. [Known limitations](#known-limitations)
10. [Reflection](#reflection)
11. [AI tools declaration](#ai-tools-declaration)

## Tech stack

| Area | Choice |
| --- | --- |
| UI | React 19, TypeScript 5.9 |
| Build tool | Vite 8 |
| Routing | React Router 7 (`HashRouter`) |
| State | Zustand (auth session, toast notifications) |
| Icons | react-icons |
| Styling | Plain CSS files in `src/styles/` |
| Linting | ESLint 10 with typescript-eslint |
| Testing | Vitest 5, React Testing Library, jsdom |

## Setup and installation

**Prerequisites**

- Node.js 20.19+ or 22.12+ (required by Vite 8)
- npm (comes with Node.js)
- Git

**Steps**

```bash
# 1. Clone the repository
git clone https://github.com/ShavindiSanthupamaLiyanage/FitSpace.git

# 2. Move into the project folder
cd FitSpace

# 3. Install dependencies
npm install
```

## Running the application

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server with hot reload. Open the URL it prints, which includes the `/fitspace/` base path, e.g. `http://localhost:5173/fitspace/`. |
| `npm run build` | Type-checks (`tsc -b`) and creates a production build in `dist/`. |
| `npm run preview` | Serves the production build locally so you can check it before deploying. |
| `npm run lint` | Runs ESLint over the project. |
| `npm test` | Runs the Vitest test suite in watch mode (re-runs on every save). |
| `npm run test:run` | Runs every test once and exits (use this for the `npm test` evidence screenshot). |
| `npm run coverage` | Runs the tests once and prints which lines they executed. |

### Testing

Tests sit next to the code they test (`ClassCard.tsx` -> `ClassCard.test.tsx`) and are written with
Vitest and React Testing Library. Shared setup is in `src/test/` (DOM matchers, automatic cleanup,
test data builders and a helper that skips the services' simulated network delay).

| Layer | What is tested | Files |
| --- | --- | --- |
| Utilities (unit) | Validators, pricing, formatting, filtering, sorting, paging, booking statistics | `src/utils/*.test.ts` |
| Services (data/API flows) | `fetch` is mocked; loading, caching, booking rules, cancelling, login, registration, password reset and every error path | `src/services/*.test.ts` |
| State and hooks | Auth session, toasts, `useAsyncData` (loading, success, error, reload, refresh) | `src/store/`, `src/hooks/` |
| Components | Elements are found by role or label, as a user would. `LoginForm`, `BookingForm`, `ProtectedRoute`, `ClassesPage` use mocked services to force success and failure cases | `src/components/**`, `src/pages/` |

### Deploying to GitHub Pages

- `vite.config.ts` sets `base: '/fitspace/'`. Change it to match your repository name before building.
- The app uses `HashRouter`, so URLs look like `/#/classes/3`. This makes page refreshes and deep links work on GitHub Pages, which cannot serve client-side routes.
- Run `npm run build` and publish the contents of `dist/` to GitHub Pages.

## Demo accounts

All demo accounts use the password `demo1234`.

| Role | Email | Can access |
| --- | --- | --- |
| Admin | `admin@fitspace.com` | Everything a member can, plus **Manage Classes** |
| Member | `ayesha@gmail.com` | Browse, book, **My Bookings** (has seeded bookings) |
| Member | `thisal@gmail.com`, `kavindu@gmail.com`, `nadeesha@gmail.com` | Browse, book, **My Bookings** |

You can also register a new member account from the Join FitSpace page.

## Implemented features

### Public

- **Home page**: hero video, class category tiles that link into the filtered catalogue, a "how it works" section and a contact form.
- **Explore classes**: a catalogue of upcoming classes with:
  - text search
  - category filter (Yoga, HIIT, Spin, Pilates, Boxing, Zumba)
  - level filter (Beginner, Intermediate, Advanced)
  - four sort options (soonest, shortest, most spots left, price)
  - pagination (6 per page)
  - availability badges, including "almost full" and "fully booked"
  - filters stored in the URL (`?q=&category=&level=&sort=&page=`), so a filtered view can be shared or bookmarked
- **Class details**: full description, instructor card, rating, room, duration, spots left and a booking panel.
- **Loading, empty and error states** on every data-driven page, with retry buttons.
- **Toast notifications** for success, error, warning and info messages.
- **Responsive layout** with a mobile navigation menu.
- **Custom 404 page.**

### Authentication (mock)

- Login and registration with form validation (name, email format, 8+ character password, matching confirmation).
- **Forgot password** flow: the password fields unlock once the email is found, and a new password must differ from the old one.
- Session stored with a mock token that **expires after 30 minutes**. An expired session is cleared and the user sees a "Session expired" toast.
- **Role-based route protection.** Anonymous users are sent to the login page and returned to the page they wanted. Non-admins cannot open `/admin/classes`.
- The navigation bar changes with the role of the signed-in user.

### Member

- **Book a class** with 1 to 3 spots per booking.
- A **price breakdown** shows the class fee, a 10% service fee and the total.
- Booking rules:
  - no duplicate confirmed bookings for the same class
  - no booking of a class that has started
  - spots cannot exceed what is left
- **My Bookings** has Upcoming and Completed tabs, summary cards (upcoming, completed, weekly streak) and booking cards.
- **Cancel a booking** through a confirmation dialog. The spots go back to the class, and the booking stays in the history as "Cancelled".

### Admin

- **Manage Classes** dashboard with summary cards (total classes, this week, seats and fill rate, revenue).
- Search and filter the class table by category and level, with pagination (10 per page).
- **Create, edit and delete classes** through a validated form modal.
  - Validation covers title, date and time (must be in the future), duration (15 to 180 minutes), capacity (1 to 100), price and description.
  - **Schedule clash detection** blocks a class that overlaps another in the same room or with the same instructor.
  - **Capacity guard**: capacity cannot drop below the spots already booked, and members who already booked keep their places.
  - **Cascade delete**: deleting a class also removes its bookings, after a confirmation dialog.

### Accessibility and code quality

- Semantic HTML with ARIA labels, a shared dialog hook for focus and keyboard behaviour (`useDialogBehavior`) and visible validation messages.
- Reusable components (`Button`, `FormInput`, `StatCard`, `Pagination`, `ConfirmDialog` and others), typed services and helpers, and shared constants.

## Screenshots

> **Add the images before submitting.** Save the screenshots in `docs/screenshots/` using the file names below, or change the paths to match.

| Page | Screenshot |
| --- | --- |
| Home page | ![Home page](docs/screenshots/home.png) |
| Explore classes (search, filters, pagination) | ![Explore classes](docs/screenshots/classes.png) |
| Class details and booking panel | ![Class details](docs/screenshots/class-details.png) |
| Login / register | ![Login](docs/screenshots/login.png) |
| My Bookings | ![My Bookings](docs/screenshots/my-bookings.png) |
| Cancel booking dialog | ![Cancel booking](docs/screenshots/cancel-booking.png) |
| Admin: Manage Classes | ![Manage classes](docs/screenshots/manage-classes.png) |
| Admin: create / edit class form | ![Class form](docs/screenshots/class-form.png) |
| Mobile view | ![Mobile view](docs/screenshots/mobile.png) |

## JSON data structure

The app loads four files from `public/data/` using `fetch`. The services read each file once, keep it in memory, and apply changes to that in-memory copy.

### `classes.json` (41 records)

An array of class records.

```json
{
  "id": 1,
  "title": "Vinyasa Flow Yoga",
  "category": "Yoga",
  "level": "Intermediate",
  "instructor": "Sanduni Jayawardena",
  "instructorYears": 8,
  "dayOffset": 1,
  "startTime": "08:00",
  "durationMins": 60,
  "room": "Studio A",
  "capacity": 20,
  "spotsLeft": 8,
  "price": 7500,
  "rating": 4.8,
  "reviews": 124,
  "description": "A fluid sequence of poses..."
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `id` | number | Unique class id |
| `title` | string | Class name |
| `category` | string | `Yoga`, `HIIT`, `Spin`, `Pilates`, `Boxing` or `Zumba` |
| `level` | string | `Beginner`, `Intermediate` or `Advanced` |
| `instructor` | string | Matches `name` in `instructors.json` |
| `instructorYears` | number | Years of experience, copied from the instructor |
| `dayOffset` | number | Days **from today**. `classService` turns it into a real `date` (`YYYY-MM-DD`), so the sample data never goes out of date. Negative values are past classes. |
| `startTime` | string | 24-hour `HH:MM` |
| `durationMins` | number | Length of the class in minutes |
| `room` | string | Studio or hall name |
| `capacity` / `spotsLeft` | number | Total seats and seats still free |
| `price` | number | Price per spot (Rs.) |
| `rating` / `reviews` | number | Average rating and number of reviews |
| `description` | string | Short description |

Past classes stay in the file, with `dayOffset` from -47 up to 14, so older bookings can still show their class details. The catalogue only lists classes that have not started.

### `bookings.json` (16 records)

```json
{
  "id": 1,
  "userId": 3,
  "classId": 1,
  "memberName": "Ayesha Perera",
  "email": "ayesha@gmail.com",
  "spots": 1,
  "bookedDaysAgo": 6,
  "status": "Confirmed"
}
```

| Field | Notes |
| --- | --- |
| `userId` | Links to `users.json` (owner of the booking) |
| `classId` | Links to `classes.json` |
| `spots` | Number of spots booked (1 to 3) |
| `bookedDaysAgo` | Converted to a real `bookingDate` timestamp when loaded |
| `status` | `Confirmed` or `Cancelled` |

### `users.json` (5 records)

```json
{
  "id": 2,
  "name": "Thisal Gamage",
  "email": "thisal@gmail.com",
  "role": "member",
  "mockPassword": "demo1234"
}
```

`role` is `member` or `admin`. `mockPassword` is plain text because this is a **demo only**. The password is never copied into the session object (`AuthUser` leaves it out).

### `instructors.json` (12 records)

```json
{ "id": 1, "name": "Sanduni Jayawardena", "years": 8, "specialty": "Yoga" }
```

It feeds the instructor dropdown in the admin class form. The years of experience are copied into the class record.

### Relationships

```
users.id  <──  bookings.userId
classes.id <── bookings.classId
instructors.name ── classes.instructor
```

## Project structure

```
FitSpace/            # repository root
├── public/
│   ├── data/            # classes, bookings, users, instructors JSON
│   ├── favicon/
│   └── videos/          # hero video
└── src/
    ├── components/      # admin, auth, bookings, classes, common, contact, layout
    ├── constants/       # categories, options, booking rules, site info
    ├── hooks/           # useAsyncData, useClassFilters, useDialogBehavior, ...
    ├── pages/           # one file per route
    ├── services/        # simulated back end (fetch JSON + in-memory state)
    ├── store/           # Zustand stores (auth, toasts)
    ├── styles/          # CSS per feature
    ├── test/            # test setup, fixtures and helpers (tests live beside the code)
    ├── types/           # shared TypeScript types
    └── utils/           # formatters, validators, pricing and class/booking helpers
```

## Known limitations

- **No real back end.** Bookings, registrations, class edits and password resets live in memory. **They reset when the page is refreshed.** Each service call adds a short delay to simulate a network request.
- **Mock security.** Passwords are stored in plain text in `users.json` and the token is a fake string. The session is kept in `sessionStorage`, so it ends when the tab closes. Like any browser storage, it can be read by an XSS attack, so a real system should use secure, HTTP-only cookies and a server that checks every request.
- **Placeholder pages.** My Profile, About, Privacy Policy, Terms of Service and Sitemap show an "under construction" page.
- Social links and contact details in the footer are placeholders.

## Reflection

> **This is a draft written from what the code does. Rewrite it in your own voice and add your own experiences before submitting. It is currently about 330 words, and the limit is 250 to 400.**

The aim of FitSpace was to build a booking app that feels like a real product while using only static JSON files. The main design decision was to put a service layer between the pages and the data. Components never fetch directly. They call functions such as `getClasses`, `createBooking` and `cancelBooking`, which load a JSON file once, keep it in memory and add a short delay to imitate a network. This kept the pages simple and means that a real API could replace the services without touching the interface.

The part that taught me the most was keeping the data consistent. A booking has to reduce the spots left in a class, a cancellation has to give them back, and deleting a class has to remove its bookings. I learned to run the step that can fail first, so nothing is left half-changed. For example, the class is only removed after its bookings have been removed. The admin form was the same kind of problem: a class cannot overlap another in the same room or with the same instructor, and capacity cannot go below the spots already taken.

Another challenge was dates. Hard-coded dates in the JSON would make every class look "past" after a few days. Storing `dayOffset` and `bookedDaysAgo`, and turning them into real dates when the data loads, solved this.

Authentication taught me the limits of a front-end-only app. Route guards and token expiry improve the experience but are not real security, and I have documented this honestly rather than pretending otherwise. Using `HashRouter` was a practical choice so that deep links survive a refresh on GitHub Pages.

If I continued, I would add a real back end with a database and proper password hashing, finish the profile page, add automated tests for the validators and pricing helpers, and persist data so it survives a refresh. Overall, I am pleased with the reusable components, typed services and clear loading, empty and error states, and the project improved my understanding of state, routing and structuring a React application.

## AI tools declaration

> **Complete this section yourself according to Section 14 of the coursework brief.** The list below is a template and must reflect what you actually used. Delete anything that does not apply.

| Tool | Where it was used | How the output was used |
| --- | --- | --- |
| `TODO: e.g. Claude Code` | `TODO: e.g. writing this README` | `TODO: e.g. generated a first draft, then reviewed and edited by me` |
| `TODO: add any other tool (Copilot, ChatGPT, etc.)` | `TODO` | `TODO` |

I confirm that I understand all of the submitted code and that any AI-assisted material was reviewed and edited by me. `TODO: adjust this statement to match the wording required in Section 14.`
