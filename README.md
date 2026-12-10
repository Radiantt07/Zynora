# Zynora

Culturally adaptive cognitive support platform for elderly dementia patients in North East India.
Built for Smart India Hackathon 2026 (SIH26003) by Team NGC Coders.

🔗 **Live prototype:** https://zynora-1dpz.onrender.com
(The first load may take around 30 seconds because of free hosting.)

> Zynora is a support tool, not a diagnostic or medical device.

---
# Zynora SIH26003 — Flask Prototype v3

## Stack
- Flask backend
- SQLite database
- HTML/CSS/JavaScript frontend only
- No React, no Bootstrap, no frontend framework

## Run on Windows
1. Install Python 3.10+.
2. Open terminal in this folder.
3. `python -m venv venv`
4. `venv\Scripts\activate`
5. `pip install -r requirements.txt`
6. `python app.py`
7. Open http://127.0.0.1:5000

## Features
- Flask REST-style API
- SQLite persistence
- Session history
- Reminder state
- Adaptive recommendation endpoint
- Memory Match with levels 1–10
- Attention with levels 1–10
- Pattern Recognition with levels 1–10
- Daily Routine Recall with levels 1–10
- Caregiver dashboard
- Progress analytics
- Voice output using browser SpeechSynthesis
- Regional-language selection prototype
- Mobile-responsive elderly-friendly UI

The adaptive engine is intentionally a transparent rule-based prototype: >=85% recent average increases level, <60% decreases level, otherwise keeps the level. For a production SIH system, this should be replaced/evaluated with validated ML and clinically appropriate criteria.
