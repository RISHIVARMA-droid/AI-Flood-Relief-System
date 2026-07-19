# 🌊 AI-Powered Flood Relief & Emergency Response System

An intelligent disaster response platform designed to help flood victims send SOS requests while enabling rescue teams to monitor, prioritize, and respond efficiently through a real-time dashboard.

---

## 📌 Project Overview

Floods are among the most devastating natural disasters, where timely rescue can save lives.

This project provides:

- A public SOS portal for victims
- A rescue dashboard for authorities
- Live location sharing using Google Maps
- AI-inspired priority scoring for emergency requests

The goal is to assist rescue teams in making faster and smarter decisions during disaster situations.

---

## ✨ Features

### 🚨 Victim Portal

- Submit SOS requests
- GPS-based live location capture
- Google Maps location sharing
- Emergency level selection
- Simple and responsive interface

### 🛟 Rescue Dashboard

- View all SOS requests
- Filter by emergency level
- View victim location on Google Maps
- Real-time request monitoring
- Rescue status tracking

### 🤖 AI Priority Scoring

Instead of displaying every SOS equally, the system intelligently assigns a **Priority Score (0–100)** by analyzing:

- Emergency keywords
- Presence of children or elderly
- Flood severity indicators
- Time elapsed since SOS submission

This helps rescue teams identify critical emergencies first.

---

## 🛠 Tech Stack

### Frontend

- HTML5
- CSS3
- JavaScript

### Backend

- Node.js
- Express.js

### Database

- PostgreSQL

### APIs

- Google Maps Embed API
- Browser Geolocation API

---

## 🏗 System Architecture

```
Victim
   │
   ▼
SOS Portal
   │
   ▼
Express Backend
   │
   ▼
PostgreSQL Database
   │
   ▼
AI Priority Scoring
   │
   ▼
Rescue Dashboard
   │
   ▼
Google Maps
```

---

## 📂 Project Structure

```
AI-Flood-Relief-System/

│

├── backend/

│ ├── server.js

│ ├── package.json

│ ├── .env

│

├── frontend/

│ ├── index.html

│ ├── dashboard.html

│ ├── script.js

│ ├── dashboard.js

│ ├── style.css

│

└── README.md
```

---

## 🚀 Installation

### Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/AI-Flood-Relief-System.git
```

### Install Dependencies

```bash
cd backend
npm install
```

### Configure Environment Variables

Create a `.env` file inside the backend folder.

```env
PORT=3000

DB_HOST=localhost
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=flood-relief
DB_PORT=5432
```

### Start Backend

```bash
node server.js
```

Open the frontend using Live Server or any local server.

---

## 📸 Screenshots

### SOS Portal

(Add Screenshot Here)

### Rescue Dashboard

(Add Screenshot Here)

### Google Maps Integration

(Add Screenshot Here)

---

## 🧠 AI Logic

The Priority Scoring Engine analyzes incoming SOS requests using rule-based intelligence.

Example:

Message:

```
Water entered our house.
3 children trapped.
Need immediate rescue.
```

Output:

```
Priority Score : 92

Status : HIGH PRIORITY
```

This enables rescue teams to respond to the most critical requests first.

---

## 🔮 Future Enhancements

- SMS-based SOS requests
- Progressive Web App (Offline Support)
- Victim clustering using GPS
- Live weather integration
- Flood prediction
- LLM-powered emergency analysis
- Rescue route optimization
- Admin authentication
- NGO & Government integration

---

## 📖 Lessons Learned

Through this project, I gained practical experience in:

- Full Stack Development
- REST API Design
- PostgreSQL Database Management
- Express.js Backend Development
- Google Maps Integration
- Geolocation APIs
- AI-inspired Decision Support Systems
- Debugging Real-world Applications

---

## 👨‍💻 Author

**Rishi Varma**

LinkedIn:
https://www.linkedin.com/in/rishivarma18062005/

GitHub:
https://github.com/RISHIVARMA-droid

---

⭐ If you found this project interesting, feel free to star the repository.
