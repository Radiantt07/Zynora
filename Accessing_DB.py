import sqlite3

conn = sqlite3.connect("mindsaathi.db")

cursor = conn.cursor()

cursor.execute("SELECT * FROM sessions")

for row in cursor.fetchall():
    print(row)

conn.close()