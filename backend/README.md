# Lost & Found Detective — Flask backend

## How to run (in VS Code terminal)

Open the terminal in your project folder, then run these commands **one at a time**:

```
cd "C:\Users\HP 360 1TB\Desktop\lost and found"
.venv\Scripts\activate
pip install -r backend\requirements.txt
cd backend
python app.py
```

Then open your browser and go to: **http://localhost:5000**

Press `Ctrl + C` in the terminal to stop the server.

## What each command does

| Command | What it does |
|---|---|
| `cd "C:\Users\HP 360 1TB\Desktop\lost and found"` | Go to your project folder |
| `.venv\Scripts\activate` | Turn on the private Python environment (you should see `(.venv)` in the prompt) |
| `pip install -r backend\requirements.txt` | Installs Flask, scikit-learn and Pillow |
| `cd backend` | Enter the backend folder where `app.py` lives |
| `python app.py` | Start the website server |

## Files in this folder

- `app.py` — the Flask server (website + API + matching engine)
- `templates/index.html` — the web page
- `static/style.css` — the visual design
- `static/app.js` — the page logic (forms, search, matches)
- `data/reports.json` — where reports are saved (created automatically)
- `uploads/` — where photos are saved (created automatically)

## Notes

- If `python app.py` says "python not found", try `py app.py` instead.
- If activating the venv fails with a scripts error, run this first:
  `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`
- The React frontend (project root, `npm run dev`) is untouched and still works separately on http://localhost:5173.
