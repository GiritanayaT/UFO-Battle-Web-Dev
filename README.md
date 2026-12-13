# 🛸 UFO Battle - Web Game

A browser-based arcade space shooter built for a Web Development practical. Players control a missile launcher to hit moving UFOs, customize game settings and visit the top leaderboard scores.

## 🛠️ Tech Stack
* **Frontend:** HTML5, CSS3, Bootstrap 5, JavaScript
* **Backend:** Node.js, Express (runs on port `10000`)

## ✨ Features
* **Gameplay:** Move the launcher left/right and fire missiles at moving UFOs—hitting a UFO doubles its speed (or resets it if already fast), while missing deducts points.
* **Custom Preferences:** Choose the number of UFOs (1, 5, or 9) and match duration (60s, 120s, or 180s), saved via `localStorage`.
* **Leaderboard & Auth:** Fetches top 10 high scores from the backend API (with local fallback data) and handles user login with token storage.

## 🚀 How to Run Locally
1. Clone this repository:
   ```bash
   git clone https://github.com
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Express server:
   ```bash
   node server.js
   ```
4. Open `index.html` in your browser.
