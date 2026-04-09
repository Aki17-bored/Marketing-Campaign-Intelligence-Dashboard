# 📊 Marketing Campaign Intelligence Dashboard

A professional-grade, full-stack marketing analytics platform designed to provide actionable insights from campaign and lead data. This dashboard streamlines marketing operations by centralizing performance metrics from multiple platforms into a single, cohesive interface.

![Next.js](https://img.shields.io/badge/Next.js-000?style=for-the-badge&logo=next.js&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)
![SQLite](https://img.shields.io/badge/SQLite-07405E?style=for-the-badge&logo=sqlite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)

---

## 🚀 Features

- **Automated Data Processing**: Effortlessly upload CSV or Excel files containing campaign performance and lead reports.
- **Real-time Analytics**: Instant calculation of key performance indicators (KPIs) including ROAS, CTR, CPC, and CPL.
- **Intelligent Insights**: Automated analysis engine that identifies the best-performing platforms and most efficient campaigns.
- **Dynamic Visualizations**: Interactive charts and graphs powered by Recharts for deep dives into campaign trends.
- **Glassmorphic UI**: High-end, modern design with smooth animations using Framer Motion.
- **Export Capabilities**: Download dashboard visualizations as high-quality images for presentations and reports.

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: [Next.js](https://nextjs.org/) (React 19)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Charts**: [Recharts](https://recharts.org/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Data Fetching**: [Axios](https://axios-http.com/)

### Backend
- **Framework**: [FastAPI](https://fastapi.tiangolo.com/) (Python)
- **Database**: SQLite with [SQLAlchemy](https://www.sqlalchemy.org/) ORM
- **Data Analysis**: [Pandas](https://pandas.pydata.org/) & [NumPy](https://numpy.org/)
- **Web Server**: [Uvicorn](https://www.uvicorn.org/)

---

## ⚙️ Getting Started

### Prerequisites
- Node.js (v18+)
- Python (v3.9+)

### Backend Setup
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run the API server:
   ```bash
   python main.py
   ```
   The backend will be available at `http://localhost:8000`.

### Frontend Setup
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

---

## 📁 Project Structure

```text
cro2/
├── backend/                # FastAPI Application
│   ├── core/               # Database configuration
│   ├── models/             # SQLAlchemy models
│   ├── schemas/            # Pydantic schemas
│   ├── services/           # Data processing logic
│   └── main.py             # API endpoints and entry point
├── frontend/               # Next.js Application
│   ├── src/                # Source code
│   │   ├── app/            # App router pages
│   │   ├── components/     # UI components
│   │   └── lib/            # Utilities and types
│   └── public/             # Static assets
└── marketing_dashboard.db  # SQLite database file
```

---

## 📈 Dashboard Metrics Explained

- **ROAS**: Return on Ad Spend (Revenue / Ad Spend).
- **CTR**: Click-Through Rate (Clicks / Impressions).
- **CPC**: Cost Per Click (Ad Spend / Clicks).
- **CPL**: Cost Per Lead (Ad Spend / Total Leads).
- **Conversion Rate**: Percentage of clicks that resulted in a lead.

---

## 📄 License

Individual/Internal Use. All rights reserved.
