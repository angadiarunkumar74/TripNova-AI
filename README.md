# TripNova

**TripNova** is a modern travel planning and location discovery web application built with React, TypeScript, and TanStack Start. It enables users to search destinations with real-time autocomplete, explore nearby places, synchronize trip itineraries, and customize themes seamlessly.

## ✨ Features
- **Smart Places Autocomplete & Discovery:** Powered by Geoapify and Google Maps APIs for fast location search and nearby point-of-interest exploration.
- **Trip Synchronization & Tools:** Dedicated client-side utilities (`trip-sync`, `trip-tools`) for managing and organizing travel plans.
- **PWA Ready:** Includes a web manifest, service worker (`sw.js`), and custom app icons for installable mobile and desktop experiences.
- **Dynamic Theme Switcher:** Built-in light/dark and modern theme switching (`theme-switcher.js`).
- **Modern Accessible UI:** Crafted with Tailwind CSS v4, Radix UI primitives, and shadcn/ui components.

## 🛠️ Tech Stack
- **Framework:** React 19, TanStack Start, TanStack Router, TanStack Query
- **Language:** TypeScript
- **Styling & UI:** Tailwind CSS v4, shadcn/ui, Radix UI, Lucide Icons
- **APIs & Maps:** Geoapify API, Google Maps JavaScript API
- **Build & Tooling:** Vite, Nitro, Bun / Node.js, ESLint, Prettier

## 📁 Project Structure
```text
├── public/                 # Static assets, PWA service worker, & trip scripts
│   ├── places-autocomplete.js
│   ├── places-discovery.js
│   ├── trip-sync.js
│   └── trip-tools.js
└── src/
    ├── components/ui/      # Reusable shadcn/ui & Radix UI components
    ├── hooks/              # Custom React hooks
    ├── lib/                # Server functions (places, discovery) & error utilities
    └── routes/             # TanStack Router file-based routes
```

## ⚙️ Getting Started

### 1. Clone the repository
```bash
git clone https://github.com
cd your-repo-name
```

### 2. Install dependencies
Using Bun (recommended, as `bun.lock` is configured) or npm:
```bash
bun install
# or
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory and add your API keys:
```env
GEOAPIFY_API_KEY=your_geoapify_api_key
VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY=your_google_maps_browser_key
VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID=your_tracking_id
```

### 4. Start the development server
```bash
bun run dev
# or
npm run dev
```

## 🔗 Lovable Integration
This project is connected to [Lovable](https://lovable.dev). Avoid force-pushing or rewriting git history on the connected branch so changes continue syncing cleanly with the Lovable editor.
