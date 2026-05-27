# BidWars — SREY 2026 Auction Platform

BidWars is a real-time, multi-room auction platform built with React, Vite, and Firebase. It features a complete admin control panel, live synchronized bidding, automated squad constraint validation (IPL style), and real-time score and penalty calculation.

## Features
- **Multi-room Architecture:** Run multiple independent auctions simultaneously.
- **Real-time Sync:** Powered by Firebase Firestore, all bids and player states update instantly across all connected screens.
- **Admin Control Panel:** Complete authority over room creation, player management, team creation, and the live auction flow (starting, pausing, selling, skipping).
- **Automated Validation:** Enforces rules like maximum squad size (11), maximum overseas players (4), and minimum positional requirements (batsmen, bowlers, wicket-keepers).
- **Score & Penalty Engine:** Automatically calculates final scores based on IPL performance points, record holder bonuses, purse bonuses, and deducts points for any squad constraint violations.
- **CSV/Excel Export:** Generate comprehensive reports of the auction results, team squads, and full bid logs with one click.

---

## 🚀 Setup Instructions

### 1. Prerequisites
- **Node.js** (v18 or higher recommended)
- A **Firebase** Account (free tier is perfectly fine)

### 2. Firebase Configuration
To enable the real-time backend, you need to create a Firebase project.

1. Go to the [Firebase Console](https://console.firebase.google.com/) and click **Add Project** (e.g., name it `bid-wars-live`).
2. Once the project is created, enable **Authentication**:
   - Go to `Build` > `Authentication` > `Sign-in method`.
   - Enable **Email/Password**.
3. Enable **Firestore Database**:
   - Go to `Build` > `Firestore Database` > `Create database`.
   - Start in **Test mode** (or update your rules later to `allow read, write: if true;`).
4. Register a Web App:
   - Click the **Web (`</>`)** icon on the Project Overview page.
   - Register the app and copy your Firebase configuration object.

### 3. Local Installation
1. Open your terminal and navigate to the project directory:
   ```bash
   cd bid-wars
   ```
2. Install the dependencies:
   ```bash
   npm install
   ```
3. Create your Environment variables:
   - Rename `.env.example` to `.env` (or create a new `.env` file).
   - Paste the values from your Firebase configuration:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key_here
   VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

### 4. Running the Application
Start the development server:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🎮 How to Use the Platform

### Admin Workflow
1. Navigate to `/admin/login` (or click the Admin link at the bottom of the Room Select page).
2. Log in using the default admin credentials:
   - **Username:** `admin`
   - **Password:** `BidwarsSrey2026`
3. **Create a Room:** Go to the *Rooms* tab and create your first auction room.
4. **Manage Players:** Go to the *Players* tab. You can add, edit, or delete players that will be available in the auction.
5. **Add Teams:** Go to the *Teams* tab, select your room, and create the participating teams. *Note: Creating a team automatically generates a login email and password for that team.*
6. **Start Auction:** Go to the *Auction Controls* tab and click **Start**. You manage the entire flow of the auction from this screen (pausing, selling, skipping, or sending players to the unsold round).
7. **Results:** After finishing the auction, go to the *Results* tab to compute final scores, apply penalties, and export the data to Excel/CSV.

### Team / Franchise Workflow
1. Navigate to the homepage or `/rooms`.
2. Select the active auction room.
3. Log in using the specific Team Email and Password provided by the Admin.
4. The **Team Dashboard** will show:
   - The live player currently on the block.
   - Live bid updates.
   - The team's remaining purse.
   - A live view of their squad and validation status (how many bowlers/batsmen are still needed).
   - A live leaderboard standings tab.

---

## 🛠️ Building for Production

When you are ready to deploy the application (e.g., to Vercel, Netlify, or Firebase Hosting), run:
```bash
npm run build
```
This will generate optimized static assets in the `dist/` folder.

---

## Troubleshooting

- **White screen or missing data?** Make sure your `.env` file is named correctly, placed in the root of the `bid-wars` directory, and contains valid Firebase credentials.
- **Permission Denied errors?** Ensure your Firestore Database rules are set to `allow read, write: if true;` as the admin panel uses a local session bypass instead of Firebase Authentication for simplified access.
