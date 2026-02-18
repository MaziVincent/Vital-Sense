# VitalSense

**AI-powered skin cancer screening system** — hybrid on-device ONNX inference + cloud MedGemma clinical reasoning.

```
┌──────────────────────────────────────────────────────────┐
│  Mobile App (React Native)                               │
│  ┌─────────────┐    ┌──────────────────────────────────┐ │
│  │ Camera       │───▶│ ONNX Runtime (on-device)        │ │
│  │ Capture      │    │ Input: 224×224 dermoscopic image │ │
│  └─────────────┘    │ Output: probability (0–1)        │ │
│                      └──────────┬───────────────────────┘ │
│                                 │                         │
│              ┌──────────────────┴──────────────────┐      │
│              │                                     │      │
│     prob < 0.21                           prob ≥ 0.21     │
│     (Low Risk)                         (Moderate/High)    │
│              │                                     │      │
│     Local JSON                           POST /analyze    │
│     response                                  │           │
│              │                                 ▼           │
│              │                    ┌────────────────────┐   │
│              │                    │  Node.js Backend   │   │
│              │                    │                    │   │
│              │                    │  → MedGemma API    │   │
│              │                    │  → Structured JSON │   │
│              │                    └────────────────────┘   │
│              │                                 │           │
│              └─────────────┬───────────────────┘           │
│                            ▼                               │
│                   ┌─────────────────┐                      │
│                   │  Result Screen  │                      │
│                   │  • Probability  │                      │
│                   │  • Risk Badge   │                      │
│                   │  • Reasoning    │                      │
│                   │  • Next Steps   │                      │
│                   │  • Disclaimer   │                      │
│                   └─────────────────┘                      │
└──────────────────────────────────────────────────────────┘
```

## Project Structure

```
vital sense/
├── backend/                  # Node.js + Express API server
│   ├── server.js             # Express server & hybrid routing
│   ├── src/
│   │   ├── prompts.js        # MedGemma system prompt & prompt builder
│   │   ├── medgemma.js       # Google Generative AI integration
│   │   └── responses.js      # Static low-risk response builder
│   ├── .env.example          # Environment variable template
│   └── package.json
│
├── mobile/                   # React Native mobile application
│   ├── App.tsx               # Entry point
│   ├── index.ts              # App registry
│   ├── src/
│   │   ├── constants.ts      # Shared types, thresholds, config
│   │   ├── theme.ts          # Medical-grade white/blue design tokens
│   │   ├── services/
│   │   │   ├── InferenceService.ts   # ONNX model loading & inference
│   │   │   └── ApiService.ts         # Backend communication
│   │   ├── screens/
│   │   │   ├── CameraScreen.tsx      # Camera capture + analysis trigger
│   │   │   └── ResultScreen.tsx      # Structured result display
│   │   └── navigation/
│   │       ├── AppNavigator.tsx      # Stack navigator
│   │       └── types.ts             # Navigation param types
│   ├── package.json
│   └── tsconfig.json
│
├── .gitignore
└── README.md
```

## Quick Start

### Backend

```bash
cd backend
npm install
cp .env.example .env        # add your GEMINI_API_KEY
npm start                   # → http://localhost:3000
```

### Mobile

```bash
cd mobile
npm install
npx pod-install             # iOS only
npm run ios                 # or: npm run android
```

> Place your `skin_cancer_model.onnx` file in the app's asset bundle
> (iOS: Xcode resources, Android: `android/app/src/main/assets/`).

## API Endpoint

| Method | Path       | Body                      | Description                           |
| ------ | ---------- | ------------------------- | ------------------------------------- |
| `POST` | `/analyze` | `{ "probability": 0.82 }` | Returns structured clinical reasoning |
| `GET`  | `/health`  | —                         | Service health check                  |

## Key Design Decisions

| Decision                    | Rationale                                             |
| --------------------------- | ----------------------------------------------------- |
| On-device ONNX inference    | Fast, offline-capable, no image upload needed         |
| Threshold at 0.21           | Low-risk cases handled locally — zero cloud cost      |
| MedGemma for high-risk only | Cost-efficient, clinically meaningful reasoning       |
| Structured JSON output      | Clean, parseable, judge/audit-friendly                |
| ABCDE rule in prompts       | Standard dermatological framework adds clinical depth |
| `temperature: 0.3`          | Deterministic medical outputs                         |

## Disclaimer

This application is intended for **screening assistance only** and does **not** provide a medical diagnosis. Always consult a qualified healthcare professional.
