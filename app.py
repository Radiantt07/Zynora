from flask import Flask, render_template, request, jsonify
import sqlite3
from datetime import datetime

app = Flask(__name__)
DB = "zynora.db"

def db():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = db()
    conn.execute("""CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient TEXT,
        game TEXT,
        level INTEGER,
        score INTEGER,
        accuracy REAL,
        duration REAL,
        created_at TEXT
    )""")
    conn.execute("""CREATE TABLE IF NOT EXISTS reminders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient TEXT,
        title TEXT,
        time TEXT,
        type TEXT,
        done INTEGER DEFAULT 0
    )""")
    if conn.execute("SELECT COUNT(*) FROM reminders").fetchone()[0] == 0:
        conn.executemany(
            "INSERT INTO reminders(patient,title,time,type) VALUES(?,?,?,?)",
            [
                ("Ravi Kumar","Medicine","09:00 AM","Medicine"),
                ("Ravi Kumar","Drink Water","10:30 AM","Hydration"),
                ("Ravi Kumar","Daily Walk","05:00 PM","Activity"),
                ("Ravi Kumar","Doctor Appointment","Tomorrow, 11:00 AM","Appointment")
            ])
    conn.commit()
    conn.close()

@app.route("/")
def home():
    return render_template("index.html")

@app.get("/api/progress")
def progress():
    conn = db()
    rows = conn.execute(
        "SELECT game, level, score, accuracy, duration, created_at FROM sessions "
        "WHERE patient=? ORDER BY id DESC LIMIT 30", ("Ravi Kumar",)
    ).fetchall()
    reminders = conn.execute(
        "SELECT id,title,time,type,done FROM reminders WHERE patient=? ORDER BY id",
        ("Ravi Kumar",)
    ).fetchall()
    conn.close()
    data = [dict(r) for r in rows]
    return jsonify({
        "sessions": data,
        "reminders": [dict(r) for r in reminders],
        "session_count": len(data)
    })

@app.post("/api/session")
def save_session():
    payload = request.get_json(force=True)
    game = str(payload.get("game","Unknown"))[:60]
    level = max(1, min(10, int(payload.get("level",1))))
    score = max(0, min(100, int(payload.get("score",0))))
    accuracy = max(0, min(100, float(payload.get("accuracy",0))))
    duration = max(0, float(payload.get("duration",0)))
    conn = db()
    conn.execute(
        "INSERT INTO sessions(patient,game,level,score,accuracy,duration,created_at) "
        "VALUES(?,?,?,?,?,?,?)",
        ("Ravi Kumar",game,level,score,accuracy,duration,
         datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    )
    conn.commit()
    conn.close()
    return jsonify({"ok": True, "message": "Session saved"})

@app.post("/api/reminder/<int:rid>/toggle")
def toggle_reminder(rid):
    conn = db()
    conn.execute("UPDATE reminders SET done = CASE done WHEN 1 THEN 0 ELSE 1 END WHERE id=?", (rid,))
    conn.commit()
    row = conn.execute("SELECT done FROM reminders WHERE id=?", (rid,)).fetchone()
    conn.close()
    return jsonify({"ok": True, "done": bool(row["done"]) if row else False})

@app.get("/api/recommendation")
def recommendation():
    conn = db()
    rows = conn.execute(
        "SELECT game, level, accuracy, score FROM sessions WHERE patient=? "
        "ORDER BY id DESC LIMIT 8", ("Ravi Kumar",)
    ).fetchall()
    conn.close()
    if not rows:
        return jsonify({"level": 1, "reason": "No previous sessions. Starting gently at Level 1."})
    avg = sum(float(r["accuracy"]) for r in rows) / len(rows)
    max_level = max(int(r["level"]) for r in rows)
    if avg >= 85:
        nxt = min(10, max_level + 1)
        reason = f"Recent average accuracy is {avg:.0f}%. The adaptive engine recommends increasing difficulty."
    elif avg < 60:
        nxt = max(1, max_level - 1)
        reason = f"Recent average accuracy is {avg:.0f}%. The adaptive engine recommends a gentler level."
    else:
        nxt = max_level
        reason = f"Recent average accuracy is {avg:.0f}%. Keep the current difficulty and continue monitoring."
    return jsonify({"level": nxt, "reason": reason})

init_db()

if __name__ == "__main__":
    app.run(debug=True)
