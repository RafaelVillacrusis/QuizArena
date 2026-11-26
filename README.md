# QuizArena

QuizArena is a real-time multiplayer quiz application built with Node.js, Express, Socket.IO, MySQL, HTML, CSS, and JavaScript.

## Requirements

Before running the project, download and install:

- **XAMPP** (https://www.apachefriends.org) — provides the MySQL database and phpMyAdmin
- **Node.js** (https://nodejs.org) — LTS version recommended
- **Git** (https://git-scm.com) — to clone the repository

## Setup

1. **Start XAMPP.** Open the XAMPP Control Panel and click **Start** on both **Apache** and **MySQL**. Both must show green before you continue. Keep XAMPP running the whole time you use the app.

2. Clone the repository and open the project folder:

   ```bash
   git clone https://github.com/RafaelVillacrusis/QuizArena.git
   cd QuizArena
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Create your `.env` file by copying `.env.example`:

   ```bash
   copy .env.example .env
   ```

   (On macOS/Linux use `cp .env.example .env`.)

   The default XAMPP MySQL login is user `root` with an empty password, which already matches `.env.example`. Change `JWT_SECRET` to a long random text.

5. Create the database and tables:

   ```bash
   npm run db:setup
   ```

   You can check the new `quizarena` database in phpMyAdmin at `http://localhost/phpmyadmin`.

6. (Optional) To create an administrator account, set `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` (at least 12 characters) in `.env`, then run:

   ```bash
   npm run admin:create
   ```

   Admin accounts are intentionally not available through public registration. Remove the bootstrap password from `.env` after account creation.

7. Start the application:

   ```bash
   npm start
   ```

8. Open `http://localhost:3000` in your browser.

## Running the tests

```bash
npm test
```

## Troubleshooting

- **`ECONNREFUSED` or "Can't connect to MySQL"** — MySQL is not running. Start it in the XAMPP Control Panel.
- **`Access denied for user 'root'`** — your MySQL root account has a password. Put it in `DB_PASSWORD` in `.env`.
- **Port 3000 already in use** — change `PORT` in `.env` (for example `PORT=3001`) and open that port instead.

## Database

The setup script applies `schema.sql`, including foreign keys, indexes, and the unique `session_id + student_id + question_id` constraint that prevents duplicate answer transactions.

Quiz edits create a new current question set and retain prior question and answer rows so completed sessions, answers, and scores remain intact. Game sessions keep the quiz title from when they were created, and games started after an edit load the latest current questions. Run `npm run db:setup` to apply the idempotent question-version and historical-title migration to an existing database.

The admin dashboard is available to provisioned admin accounts and uses live user, quiz, session, and database data.

## Project Documents

- [AI Prompts Documentation](AI_PROMPTS.md)
- [Individual Contribution Report](CONTRIBUTIONS.md)
