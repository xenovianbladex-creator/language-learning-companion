const express = require("express");
const app = express();
const db = require("./db");
const session = require("express-session");
const bcrypt = require("bcrypt");

/* ---------- MIDDLEWARE ---------- */

app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: "secret-key",
    resave: false,
    saveUninitialized: false
  })
);

/* ---------- AUTH GUARDS ---------- */

function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
}

function requireAdmin(req, res, next) {
  if (req.session.user?.role !== "ADMIN") {
    return res.send("Access denied");
  }
  next();
}

// /* ---------- TEMP ADMIN SEED ---------- */
// /* (Safe for now – will be removed later) */

// bcrypt.hash("admin123", 10).then(hash => {
//   db.run(
//     `INSERT OR IGNORE INTO users (name, email, password, role)
//      VALUES (?, ?, ?, ?)`,
//     ["Teacher", "teacher@college.com", hash, "ADMIN"]
//   );
// });

/* ---------- ROUTES ---------- */

app.get("/", (req, res) => {
  res.redirect("/login");
});

/* Login page */
app.get("/login", (req, res) => {
  res.sendFile(__dirname + "/views/login.html");
});

/* Login logic */
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.get(
    "SELECT * FROM users WHERE email = ?",
    [email],
    (err, user) => {
      if (err) return res.send("Database error");
      if (!user) return res.send("User not found");

      bcrypt.compare(password, user.password, (err, match) => {
        if (!match) return res.send("Invalid password");

        req.session.user = {
          id: user.id,
          role: user.role,
          name: user.name
        };

        if (user.role === "ADMIN") {
          res.redirect("/admin");
        } else {
          res.redirect("/student");
        }
      });
    }
  );
});

/* ---------- ADMIN DASHBOARD ---------- */
app.get("/admin", requireLogin, requireAdmin, (req, res) => {
  res.sendFile(__dirname + "/views/admin.html");
});

/* ---------- INVITE STUDENT ---------- */
app.post("/invite", requireLogin, requireAdmin, async (req, res) => {
  const { name, email, password } = req.body;

  const hash = await bcrypt.hash(password, 10);

  db.run(
    `INSERT INTO users (name, email, password, role, invited_by)
     VALUES (?, ?, ?, 'STUDENT', ?)`,
    [name, email, hash, req.session.user.id],
    (err) => {
      if (err) {
        return res.send("Error creating student");
      }
      res.redirect("/admin");
    }
  );
});

/* ---------- FETCH STUDENT LIST ---------- */
app.get("/students", requireLogin, requireAdmin, (req, res) => {
  db.all(
    `SELECT name, email FROM users
     WHERE role = 'STUDENT' AND invited_by = ?`,
    [req.session.user.id],
    (err, rows) => {
      if (err) {
        return res.send("Error fetching students");
      }
      res.json(rows);
    }
  );
});

/* ---------- STUDENT COUNT ---------- */
app.get("/student-count", requireLogin, requireAdmin, (req, res) => {
  db.get(
    `SELECT COUNT(*) as count FROM users
     WHERE role = 'STUDENT' AND invited_by = ?`,
    [req.session.user.id],
    (err, row) => {
      if (err) {
        return res.send("Error fetching student count");
      }
      res.json({ totalStudents: row.count });
    }
  );
});

/* ---------- STUDENT DASHBOARD ---------- */
app.get("/student", requireLogin, (req, res) => {
  res.send("Welcome Student");
});

/* ----------  Logout Route  ---------- */
app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});

/* ---------- SERVER (ALWAYS LAST) ---------- */
app.listen(3030, () => {
  console.log("Server running on http://localhost:3030");
});
