const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// ─── DB CONNECTION ────────────────────────────────────────────────────────────
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "insurance_new"
});

db.connect((err) => {
    if (err) console.log("DB ERROR:", err);
    else console.log("✅ MySQL Connected");
});

// ─── HOME ─────────────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
    res.send("Insurance Policy Management API Running...");
});

// ─── LOGIN ────────────────────────────────────────────────────────────────────
// Stores plain-text passwords for demo; use bcrypt in production.
app.post("/login", (req, res) => {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
        return res.status(400).json({ message: "All fields are required" });
    }

    db.query(
        "SELECT id, email, name, role FROM users WHERE email=? AND password=? AND role=?",
        [email, password, role],
        (err, result) => {
            if (err) return res.status(500).json({ message: "DB error" });
            if (result.length > 0) {
                return res.json({ message: "Login Successful", user: result[0] });
            }
            res.status(401).json({ message: "Invalid credentials or role mismatch" });
        }
    );
});

// ─── POLICIES ─────────────────────────────────────────────────────────────────
app.post("/add-policy", (req, res) => {
    const { policy_name, policy_type, premium, coverage, description } = req.body;

    if (!policy_name || !policy_type || !premium || !coverage) {
        return res.status(400).json({ message: "All fields are required" });
    }

    db.query(
        "INSERT INTO policies (policy_name, policy_type, premium, coverage, description) VALUES (?, ?, ?, ?, ?)",
        [policy_name, policy_type, premium, coverage, description || ""],
        (err, result) => {
            if (err) return res.status(500).json({ message: "DB error: " + err.message });
            res.json({ message: "Policy added successfully", id: result.insertId });
        }
    );
});

app.get("/policies", (req, res) => {
    db.query("SELECT * FROM policies ORDER BY id DESC", (err, result) => {
        if (err) return res.status(500).json({ message: "DB error" });
        res.json(result);
    });
});

app.put("/update-policy/:id", (req, res) => {
    const { policy_name, policy_type, premium, coverage, description } = req.body;

    db.query(
        "UPDATE policies SET policy_name=?, policy_type=?, premium=?, coverage=?, description=? WHERE id=?",
        [policy_name, policy_type, premium, coverage, description || "", req.params.id],
        (err) => {
            if (err) return res.status(500).json({ message: "DB error" });
            res.json({ message: "Policy updated successfully" });
        }
    );
});

app.delete("/delete-policy/:id", (req, res) => {
    db.query("DELETE FROM policies WHERE id=?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ message: "DB error" });
        res.json({ message: "Policy deleted" });
    });
});

// ─── APPLICATIONS ─────────────────────────────────────────────────────────────
app.post("/apply-policy", (req, res) => {
    const { user_id, policy_id } = req.body;

    if (!user_id || !policy_id) {
        return res.status(400).json({ message: "User ID and Policy ID required" });
    }

    // Prevent duplicate active applications
    db.query(
        "SELECT id FROM applications WHERE user_id=? AND policy_id=? AND status='Pending'",
        [user_id, policy_id],
        (err, existing) => {
            if (err) return res.status(500).json({ message: "DB error" });
            if (existing.length > 0) {
                return res.status(409).json({ message: "You already have a pending application for this policy" });
            }

            db.query(
                "INSERT INTO applications (user_id, policy_id, status) VALUES (?, ?, 'Pending')",
                [user_id, policy_id],
                (err2, result) => {
                    if (err2) return res.status(500).json({ message: "DB error" });
                    res.json({ message: "Policy applied successfully! Awaiting agent approval.", id: result.insertId });
                }
            );
        }
    );
});

// All applications (Agent view)
app.get("/applications", (req, res) => {
    db.query(
        `SELECT a.*, u.name AS customer_name, u.email AS customer_email, p.policy_name, p.premium
         FROM applications a
         JOIN users u ON a.user_id = u.id
         JOIN policies p ON a.policy_id = p.id
         ORDER BY a.applied_at DESC`,
        (err, result) => {
            if (err) return res.status(500).json({ message: "DB error" });
            res.json(result);
        }
    );
});

// Customer's own applications
app.get("/my-applications/:user_id", (req, res) => {
    db.query(
        `SELECT a.id, a.user_id, a.policy_id, a.status, a.applied_at,
                p.policy_name, p.policy_type, p.premium, p.coverage,
                pay.payment_status, pay.amount, pay.id AS payment_id
         FROM applications a
         JOIN policies p ON a.policy_id = p.id
         LEFT JOIN payments pay ON a.id = pay.application_id
         WHERE a.user_id = ?
         ORDER BY a.applied_at DESC`,
        [req.params.user_id],
        (err, result) => {
            if (err) return res.status(500).json({ message: "DB error" });
            res.json(result);
        }
    );
});

// Agent approve/reject application + auto-create payment on approval
app.put("/update-application/:id", (req, res) => {
    const applicationId = req.params.id;
    const { status } = req.body;

    if (!["Approved", "Rejected", "Pending"].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
    }

    db.query(
        "UPDATE applications SET status=? WHERE id=?",
        [status, applicationId],
        (err) => {
            if (err) return res.status(500).json({ message: "Application update failed" });

            if (status !== "Approved") {
                return res.json({ message: `Application ${status}` });
            }

            // Auto-create payment record on approval
            db.query(
                "SELECT a.user_id, a.policy_id, p.premium FROM applications a JOIN policies p ON a.policy_id=p.id WHERE a.id=?",
                [applicationId],
                (err, appResult) => {
                    if (err || appResult.length === 0) return res.status(500).json({ message: "Application not found" });

                    const { user_id, policy_id, premium } = appResult[0];

                    db.query(
                        "SELECT id FROM payments WHERE application_id=?",
                        [applicationId],
                        (err, existing) => {
                            if (existing && existing.length > 0) {
                                return res.json({ message: "Application Approved (payment record already exists)" });
                            }

                            db.query(
                                `INSERT INTO payments (application_id, user_id, policy_id, amount, payment_status, payment_date)
                                 VALUES (?, ?, ?, ?, 'Pending', NOW())`,
                                [applicationId, user_id, policy_id, premium],
                                (err) => {
                                    if (err) return res.status(500).json({ message: "Payment creation failed" });
                                    res.json({ message: "Application Approved & Payment record created" });
                                }
                            );
                        }
                    );
                }
            );
        }
    );
});

app.delete("/delete-application/:id", (req, res) => {
    db.query("DELETE FROM applications WHERE id=?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ message: "DB error" });
        res.json({ message: "Application withdrawn" });
    });
});

// ─── PAYMENTS ─────────────────────────────────────────────────────────────────
app.get("/payments", (req, res) => {
    db.query(
        `SELECT pay.*, u.name AS customer_name, p.policy_name
         FROM payments pay
         JOIN users u ON pay.user_id = u.id
         JOIN policies p ON pay.policy_id = p.id
         ORDER BY pay.payment_date DESC`,
        (err, result) => {
            if (err) return res.status(500).json({ message: "DB error" });
            res.json(result);
        }
    );
});

// Customer pays their pending payment
app.post("/pay-by-application/:id", (req, res) => {
    const applicationId = req.params.id;

    db.query(
        `SELECT a.user_id, a.policy_id, p.premium FROM applications a JOIN policies p ON a.policy_id=p.id WHERE a.id=?`,
        [applicationId],
        (err, result) => {
            if (err) return res.status(500).json({ message: "DB error" });
            if (result.length === 0) return res.status(404).json({ message: "Application not found" });

            const { user_id, policy_id, premium } = result[0];

            db.query("SELECT id, payment_status FROM payments WHERE application_id=?", [applicationId], (err, existing) => {
                if (err) return res.status(500).json({ message: "DB error" });

                if (existing.length === 0) {
                    db.query(
                        `INSERT INTO payments (application_id, user_id, policy_id, amount, payment_status, payment_date) VALUES (?, ?, ?, ?, 'Paid', NOW())`,
                        [applicationId, user_id, policy_id, premium],
                        (err) => {
                            if (err) return res.status(500).json({ message: "Insert failed" });
                            res.json({ message: "Payment successful!" });
                        }
                    );
                } else {
                    if (existing[0].payment_status === "Paid") {
                        return res.status(409).json({ message: "Payment already completed" });
                    }
                    db.query(
                        "UPDATE payments SET payment_status='Paid', payment_date=NOW() WHERE application_id=?",
                        [applicationId],
                        (err) => {
                            if (err) return res.status(500).json({ message: "Update failed" });
                            res.json({ message: "Payment successful!" });
                        }
                    );
                }
            });
        }
    );
});

app.put("/update-payment/:id", (req, res) => {
    const { payment_status } = req.body;
    db.query(
        "UPDATE payments SET payment_status=? WHERE id=?",
        [payment_status, req.params.id],
        (err) => {
            if (err) return res.status(500).json({ message: "DB error" });
            res.json({ message: "Payment updated" });
        }
    );
});

// ─── CLAIMS ───────────────────────────────────────────────────────────────────
app.post("/submit-claim", (req, res) => {
    const { user_id, policy_id, claim_reason } = req.body;

    if (!user_id || !policy_id || !claim_reason) {
        return res.status(400).json({ message: "All fields required" });
    }

    // Must have an approved application for this policy
    db.query(
        "SELECT id FROM applications WHERE user_id=? AND policy_id=? AND status='Approved'",
        [user_id, policy_id],
        (err, result) => {
            if (err) return res.status(500).json({ message: "DB error" });
            if (result.length === 0) {
                return res.status(403).json({ message: "No approved policy found. You can only claim on approved policies." });
            }

            db.query(
                "INSERT INTO claims (user_id, policy_id, claim_reason, status, submitted_at) VALUES (?, ?, ?, 'Pending', NOW())",
                [user_id, policy_id, claim_reason],
                (err2, ins) => {
                    if (err2) return res.status(500).json({ message: "DB error: " + err2.message });
                    res.json({ message: "Claim submitted successfully", id: ins.insertId });
                }
            );
        }
    );
});

// All claims (Agent view)
app.get("/claims", (req, res) => {
    db.query(
        `SELECT c.*, u.name AS customer_name, p.policy_name
         FROM claims c
         JOIN users u ON c.user_id = u.id
         JOIN policies p ON c.policy_id = p.id
         ORDER BY c.submitted_at DESC`,
        (err, result) => {
            if (err) return res.status(500).json({ message: "DB error" });
            res.json(result);
        }
    );
});

// Customer's own claims
app.get("/my-claims/:user_id", (req, res) => {
    db.query(
        `SELECT c.*, p.policy_name, p.policy_type
         FROM claims c
         JOIN policies p ON c.policy_id = p.id
         WHERE c.user_id = ?
         ORDER BY c.submitted_at DESC`,
        [req.params.user_id],
        (err, result) => {
            if (err) return res.status(500).json({ message: "DB error" });
            res.json(result);
        }
    );
});

app.put("/update-claim/:id", (req, res) => {
    const { status } = req.body;
    if (!["Approved", "Rejected", "Pending"].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
    }

    db.query(
        "UPDATE claims SET status=? WHERE id=?",
        [status, req.params.id],
        (err) => {
            if (err) return res.status(500).json({ message: "DB error" });
            res.json({ message: `Claim ${status}` });
        }
    );
});

// ─── START SERVER ─────────────────────────────────────────────────────────────
app.listen(5001, () => {
    console.log("🚀 Server running on http://localhost:5001");
});

/*
──────────────────────────────────────────────
  MySQL Schema (run once to set up the DB)
──────────────────────────────────────────────

CREATE DATABASE IF NOT EXISTS insurance_new;
USE insurance_new;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('agent','customer') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE policies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  policy_name VARCHAR(100) NOT NULL,
  policy_type VARCHAR(50) NOT NULL,
  premium DECIMAL(10,2) NOT NULL,
  coverage VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  policy_id INT NOT NULL,
  status ENUM('Pending','Approved','Rejected') DEFAULT 'Pending',
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (policy_id) REFERENCES policies(id)
);

CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  application_id INT NOT NULL,
  user_id INT NOT NULL,
  policy_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_status ENUM('Pending','Paid') DEFAULT 'Pending',
  payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (application_id) REFERENCES applications(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (policy_id) REFERENCES policies(id)
);

CREATE TABLE claims (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  policy_id INT NOT NULL,
  claim_reason TEXT NOT NULL,
  status ENUM('Pending','Approved','Rejected') DEFAULT 'Pending',
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (policy_id) REFERENCES policies(id)
);

-- Sample users (password is stored plain for demo)
INSERT INTO users (name, email, password, role) VALUES
('Rajesh Kumar', 'agent@insure.com', 'agent123', 'agent'),
('Priya Sharma', 'customer@insure.com', 'cust123', 'customer');
*/