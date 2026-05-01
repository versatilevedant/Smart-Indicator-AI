# Smart Indicator

A full-stack web application inspired by the Mumbai m-Indicator app UI.

## 🚀 Tech Stack

### Frontend
- **React 18** - Component-based UI
- **Vite** - Fast build tool and dev server
- **TailwindCSS** - Utility-first styling
- **Zustand** - Lightweight state management
- **React Router v6** - Client-side routing
- **Framer Motion** - Smooth animations
- **React Icons** - Icon library

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **CORS** - Cross-origin support

## 📁 Project Structure

```
mIndicator/
├── client/                    # Frontend (React + Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx     # Navigation bar with theme toggle
│   │   │   └── Layout.jsx     # App layout wrapper
│   │   ├── pages/
│   │   │   ├── Home.jsx       # Home grid with service cards
│   │   │   └── Placeholder.jsx # Placeholder for future pages
│   │   ├── store/
│   │   │   └── themeStore.js  # Zustand theme store
│   │   ├── services/
│   │   │   └── api.js         # API utility functions
│   │   ├── App.jsx            # Root component with routes
│   │   ├── main.jsx           # Entry point
│   │   └── index.css          # Global styles
│   ├── public/                # Static assets
│   ├── index.html             # HTML template
│   ├── vite.config.js         # Vite configuration
│   ├── tailwind.config.js     # Tailwind configuration
│   └── package.json
│
└── server/                    # Backend (Express)
    ├── index.js               # Express server with API routes
    └── package.json
```

## ✨ Features Implemented

### 1. Header Component
- **Red top bar** (`#d32f2f`)
- **Hamburger menu** - Opens animated sidebar with navigation links
- **City display** - "Mumbai" centered in header
- **NEWS button** - Routes to news page
- **Theme toggle** - Sun/Moon icon switches between dark/light mode

### 2. Theme System
- **Dark Mode** 
  - Background: `#121212`
  - Cards: `#1e1e1e`
  - Text: white
- **Light Mode**
  - Background: `#f5f5f5`
  - Cards: white
  - Text: dark grey
- **Persistence** - Theme preference saved to `localStorage`
- **Smooth transitions** - CSS transitions on theme change

### 3. Home Grid
- **Responsive layout**
  - 4 columns on desktop
  - 2 columns on mobile
- **12 Service Cards**:
  - Local (Train)
  - Bus
  - Express
  - MSRTC
  - Train Chat
  - Mono
  - Metro
  - Auto
  - Cab
  - Ferry
  - Jobs
  - Map
- **Animations**
  - Staggered entrance animation
  - Hover scale effect (`scale: 1.06`)
  - Click feedback (`scale: 0.97`)
- **Colored icons** - Each card has a unique color theme

### 4. Routing
- React Router with nested routes
- All cards route to placeholder pages
- Back button on placeholder pages
- Clean URL structure

### 5. Backend API
- Health check endpoint: `GET /api/health`
- Stub endpoints for services:
  - `/api/local`
  - `/api/bus`
  - `/api/metro`
- CORS enabled for frontend communication

## 🏃‍♂️ Running the Project

### Prerequisites
- Node.js (v16 or higher)
- npm

### Installation

1. **Install all dependencies**:
   ```bash
   npm run install:all
   ```
   
   Or manually:
   ```bash
   cd client && npm install
   cd ../server && npm install
   ```

### Development

**Option 1: Run both servers separately** (Recommended)

1. **Terminal 1 - Backend**:
   ```bash
   cd server
   npm run dev
   ```
   Server runs on `http://localhost:5000`

2. **Terminal 2 - Frontend**:
   ```bash
   cd client
   npm run dev
   ```
   Frontend runs on `http://localhost:3000`

**Option 2: Run with single command** (Windows)

```bash
npm run dev
```

### Production Build

```bash
cd client
npm run build
npm run preview
```

## 🎨 UI Design

### Color Palette
- **Primary Red**: `#d32f2f`
- **Dark Background**: `#121212`
- **Dark Card**: `#1e1e1e`
- **Light Background**: `#f5f5f5`

### Typography
- Font: Segoe UI
- Smooth font rendering enabled

### Components
- Rounded corners on cards
- Subtle shadows
- Smooth transitions
- Responsive padding and spacing

## 📝 API Endpoints

### Health Check
```http
GET /api/health
```
**Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-02-28T07:06:03.863Z"
}
```

### Service Endpoints (Placeholders)
- `GET /api/local` - Local trains data
- `GET /api/bus` - Bus routes data
- `GET /api/metro` - Metro information

## 🔧 Configuration

### Vite Dev Server
- Port: `3000`
- Proxy: `/api` → `http://localhost:5000`

### Express Server
- Port: `5000` (configurable via `PORT` env variable)
- CORS: Enabled
- JSON parsing: Enabled

## 🚧 Future Enhancements

The current implementation provides:
- ✅ Navigation and routing
- ✅ Layout structure
- ✅ Responsive design
- ✅ Theme toggle system
- ✅ Backend API skeleton

**Ready for feature implementation**:
- [ ] Train schedules and timings
- [ ] Bus route search
- [ ] Real-time updates
- [ ] Maps integration (Leaflet/Google Maps)
- [ ] Charts and analytics (Recharts)
- [ ] User authentication
- [ ] Favorites system
- [ ] Push notifications

## 📱 Responsive Design

- **Mobile** (< 640px): 2-column grid
- **Tablet** (640px - 768px): 3-column grid
- **Desktop** (> 768px): 4-column grid

## 🎯 Status

✅ **Project is fully functional**
- Both frontend and backend are running without errors
- All routes are working
- Theme toggle persists across sessions
- Animations are smooth
- Build process completes successfully

## 🐛 Troubleshooting

### Port Already in Use
If you see `EADDRINUSE` error:

**Windows:**
```powershell
Get-NetTCPConnection -LocalPort 5000 | Select-Object -ExpandProperty OwningProcess | ForEach-Object {Stop-Process -Id $_ -Force}
```

**Linux/Mac:**
```bash
lsof -ti:5000 | xargs kill -9
```

### Dependencies Not Installing
Clear npm cache and retry:
```bash
npm cache clean --force
cd client && npm install
cd ../server && npm install
```

## 📄 License

MIT License - Free to use and modify

## 👨‍💻 Development Notes

- Uses ES modules (`"type": "module"`)
- Node.js watch mode for auto-restart
- Hot module replacement (HMR) in Vite
- Tailwind JIT mode for fast compilation
