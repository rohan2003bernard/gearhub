# GearHub - Vehicle Market Intelligence & AI Copilot

GearHub is a cross-platform application that provides intelligent vehicle market insights, real-time comparisons, and an embedded AI Copilot (GearBot) for multi-modal diagnostics and dashboard filtering.

## Architecture

- **Frontend:** Next.js (React), Tailwind CSS, Recharts for data visualization, and Lucide React for icons. (Original architecture requested Flutter, but currently built as a Next.js web application for AI Studio).
- **Backend (Proposed):** FastAPI (Python) with LangGraph/LangChain. (A Next.js API route is currently implemented for the Gemini AI).
- **Database:** Supabase (PostgreSQL) with `pgvector` for OEM manual embeddings.

## Features

- **Market Dashboard:** Real-time metrics, depreciation charts, and vehicle spec matrices.
- **AI Copilot (GearBot):** Chat interface powered by Gemini 1.5 Pro to update dashboard filters via function calling and perform image-based diagnostics.
- **Dark Mode:** Fully supported dark and light modes.
- **Price Alerts:** Set custom threshold price alerts for specific vehicles.
- **Comparison Tool:** Select multiple vehicles to compare features side-by-side.

## Requirements

The backend requires the dependencies listed in `requirements.txt`:
\`\`\`bash
pip install -r requirements.txt
\`\`\`

## Running the Application

1. Install dependencies:
\`\`\`bash
npm install
\`\`\`

2. Set environment variables in `.env` based on `.env.example`.
3. Start the development server:
\`\`\`bash
npm run dev
\`\`\`
