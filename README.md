# Tablero Académico

An academic tracker that answers three questions: what is due, how am I doing in each course, and what grade do I still need to pass.

**Live demo:** https://tablero-academico.onrender.com

> The first visit after a period of inactivity can take up to a minute, because the free hosting instance goes to sleep when nobody is using it.

<p align="center">
  <img src="docs/screenshots/03a-cafe-top.png" alt="Tablero Académico, current version" width="850">
</p>

## Why I built it

Professors announce the grading structure on the first day of the semester: how much the midterms are worth, how much the assignments, whether there is a final project, and whether attendance counts. After that, keeping track of all of it is up to the student. I wanted a tool where the structure is entered once and the arithmetic is done for me, including the question I actually care about at the end of the semester: what do I need on what is left to pass?

## Features

- **Grading structure per course.** Each course defines the percentage of midterms, assignments, final project, final exam and attendance. The percentages must add up to 100.
- **Minimum grade to pass.** The app computes the accumulated grade, the current average and the score needed on the remaining evaluations, and flags a course as at risk when that score goes above 100.
- **Midterms.** The number announced by the professor is configurable, and it can be adjusted when fewer are held than announced.
- **Assignments.** No count is needed. They are averaged and that average carries the assignment percentage.
- **Attendance control.** The class schedule, the first day of classes and the number of weeks generate every class session of the semester. Each one can be marked as attended, missed or cancelled, and the attendance percentage is converted into points. For example, attendance worth 5% with 10 classes and 5 attended gives 2.5%.
- **Deadlines by urgency.** Pending work is sorted by due date and color coded: red under 48 hours, yellow within the week, green otherwise, blue once delivered.
- **User accounts.** Registration and login, with each person only seeing their own courses.
- **Export.** Download a JSON backup of your data.
- **Built in instructions.** A welcome window explains how to use the app and can be reopened at any time.

## Screenshots

### Log in and create a course

| Log in | New course |
|---|---|
| ![Login](docs/screenshots/06-login.png) | ![Create course](docs/screenshots/07-create-course.png) |

### Daily use

| Pending work by urgency | Attendance control |
|---|---|
| ![Pending list](docs/screenshots/08-pending-list.png) | ![Attendance](docs/screenshots/09-attendance.png) |

### Course summary

![Course summary](docs/screenshots/10-course-summary.png)

### Built in instructions

![How to use window](docs/screenshots/04-how-to-use.png)

## Design evolution

The interface went through three iterations. The current theme is a cozy autumn café, with warm colors, coffee cups and a welcome window with instructions.

### First version

| Top | Bottom |
|---|---|
| ![First version, top](docs/screenshots/01a-first-version-top.png) | ![First version, bottom](docs/screenshots/01b-first-version-bottom.png) |

### Pink version

| Top | Bottom |
|---|---|
| ![Pink version, top](docs/screenshots/02a-pink-version-top.png) | ![Pink version, bottom](docs/screenshots/02b-pink-version-bottom.png) |

### Current version

| Top | Bottom |
|---|---|
| ![Café theme, top](docs/screenshots/03a-cafe-top.png) | ![Café theme, bottom](docs/screenshots/03b-cafe-bottom.png) |

## How grades are calculated

All grades are on a scale of 0 to 100.

- **Midterms.** Each one is worth the midterm percentage divided by the number of midterms. If a course has 3 midterms worth 30% in total, each is worth 10%.
- **Assignments.** The average of the graded assignments multiplied by the assignment percentage.
- **Final project and final exam.** A single activity each, worth their full percentage.
- **Attendance.** The attendance percentage multiplied by attended classes and divided by total classes, excluding cancelled ones.
- **Accumulated points.** The sum of the contributions above.
- **Needed grade.** `(minimum grade − accumulated points) ÷ remaining weight × 100`, where the remaining weight is the share of the final grade not yet evaluated.

Example: minimum grade 71, midterms 30% with 3 in total, assignments 20%, final project 20%, final exam 30%. With 85 on the first midterm and 90 on the first assignment, the accumulated grade is 26.5 and about 63.6 is needed on what remains.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Java 25, Spring Boot 4, Spring Web MVC, Spring Data JPA, Hibernate |
| Security | Spring Security, BCrypt password hashing, HTTP session cookies |
| Database | PostgreSQL in production, H2 for local development |
| Frontend | HTML, CSS and plain JavaScript served by the Spring Boot application |
| Build and deploy | Maven, Docker, Render, Neon |

## Architecture

The backend is a layered Java application. The frontend only displays data: every business rule and every calculation lives in the backend.

```
tablero-academico/
├── Dockerfile
├── pom.xml
├── docs/screenshots/      images used in this README
└── src/main/
    ├── java/com/tablero/tablero/
    │   ├── controlador/   REST controllers and error handling
    │   ├── servicio/      business rules and grade calculations
    │   ├── repositorio/   Spring Data JPA repositories
    │   ├── modelo/        JPA entities and response views
    │   ├── seguridad/     Spring Security configuration
    │   └── TableroApplication.java
    └── resources/
        ├── application.properties
        └── static/        frontend: index.html, css, js
```

The same Spring Boot application serves the REST API and the static frontend, so the browser talks to a single origin and no CORS configuration is needed.

## REST API

All `/api` routes except `/api/auth/**` require an authenticated session.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/registro` | Create an account and start a session |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/salir` | Log out |
| GET | `/api/auth/yo` | Current user |
| GET | `/api/datos` | Courses, activities and calculated summaries |
| POST | `/api/materias` | Create a course |
| DELETE | `/api/materias/{id}` | Delete a course and its activities |
| PUT | `/api/materias/{id}/parciales?cantidad=` | Adjust the number of midterms |
| PUT | `/api/materias/{id}/clases/{fecha}?estado=` | Mark a class as attended, missed or cancelled |
| POST | `/api/materias/{id}/marcar-pasadas` | Mark past classes as attended |
| POST | `/api/actividades` | Create an activity |
| PUT | `/api/actividades/{id}/estado?estado=` | Mark an activity as pending or delivered |
| PUT | `/api/actividades/{id}/nota?valor=` | Record a grade |
| DELETE | `/api/actividades/{id}` | Delete an activity |

## Security

- Passwords are stored as BCrypt hashes, never in plain text.
- Session cookies are `HttpOnly` and `SameSite=Strict`, and `Secure` in production.
- Every operation checks in the service layer that the course belongs to the logged in user, so identifiers from other accounts cannot be used.
- Input is validated on the server: percentages, grades, dates, category types and schedule.

## Run it locally

Requirements: JDK 25, as configured in `pom.xml`. With an older JDK, lower the `java.version` property.

```bash
git clone https://github.com/alisonbrathwaite/tablero-academico.git
cd tablero-academico
./mvnw spring-boot:run
```

Open `http://localhost:8080`. Without any configuration the app uses a local H2 database stored in the `data/` folder.

### Configuration

| Variable | Default | Purpose |
|---|---|---|
| `DB_URL` | local H2 file | JDBC URL, for example `jdbc:postgresql://HOST/DB?sslmode=require` |
| `DB_USER` | `sa` | Database user |
| `DB_PASSWORD` | empty | Database password |
| `PORT` | `8080` | HTTP port |
| `COOKIE_SECURE` | `false` | Set to `true` when served over HTTPS |

No credentials are stored in the repository. They are read from the environment.

To test against a PostgreSQL database from a local machine:

```bash
export DB_URL="jdbc:postgresql://HOST/DB?sslmode=require"
export DB_USER="user"
export DB_PASSWORD='password'
./mvnw spring-boot:run
```

Clear the variables afterwards so the app goes back to the local H2 database:

```bash
unset DB_URL DB_USER DB_PASSWORD
```

## Development workflow

The daily cycle is: change the code, test it locally, then commit and push.

```bash
cd ~/tablero-academico            # enter the project
git pull                          # get the latest changes
code .                            # open it in VS Code
./mvnw spring-boot:run            # run it, stop it with Ctrl + C
git status                        # see what changed
git add .                         # stage everything
git commit -m "What I changed"    # save with a message
git push                          # upload to GitHub
```

Restart the server whenever Java files or the `static` folder change, and force a browser reload with Ctrl + F5.

### Useful commands

```bash
pwd                               # where am I
ls -a                             # list files, including hidden ones
cd ..                             # go up one folder
cat file                          # show a file
grep -c "text" file               # count the lines that contain a text
rm -rf data                       # delete the local H2 database
git log --oneline -5              # last five commits
git diff                          # changes line by line
git restore path/to/file          # discard the changes of a file
```

If port 8080 is already in use, another instance of the server is running. Stop it with Ctrl + C in its terminal, or find the process:

```bash
netstat -ano | findstr :8080
taskkill //PID <number> //F
```

### Where things live

| What | Path |
|---|---|
| Frontend | `src/main/resources/static/` |
| Configuration | `src/main/resources/application.properties` |
| Java code | `src/main/java/com/tablero/tablero/` |
| Dependencies | `pom.xml` |
| Container image | `Dockerfile` |
| README images | `docs/screenshots/` |

### Troubleshooting

| Symptom | What to check |
|---|---|
| `fatal: not a git repository` | The terminal is not inside the project folder. Run `cd ~/tablero-academico`. |
| `./mvnw: No such file` | Same cause, wrong folder. |
| The page looks old | Restart the server and press Ctrl + F5. |
| The server does not start | Scroll up to the first line with `ERROR` or `Caused by`. |
| The page is blank | Open the browser console with F12 and look for the first red error. |

On Git Bash for Windows, paste with right click or Shift + Insert, because Ctrl + V does not work there.

## Deployment

The app is packaged with the included multi-stage `Dockerfile` and runs on Render. The database is a PostgreSQL instance on Neon. Render and Neon receive the variables above, and Hibernate creates the schema on first start.

| Render service | Neon tables |
|---|---|
| ![Deployment](docs/screenshots/05-deployment.png) | ![Neon tables](docs/screenshots/11-neon-tables.png) |

Every push to `main` triggers a new deployment. Accounts and data live in the database, so they survive restarts and redeploys.

## Known limitations and next steps

- Password recovery by email.
- Rate limiting on failed login attempts.
- Account deletion from the interface.
- Automated tests for the grade calculations.
- CSRF token on top of the `SameSite=Strict` protection.
- Sessions are held in server memory, so users sign in again after each deployment.

## Author

Alison Brathwaite
