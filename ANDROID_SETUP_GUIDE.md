# PG Manager AI - Android App Setup Guide (Free)

This guide explains how to turn the PG Manager AI web app into an Android application completely free.

## Option 1: PWA Installation (Easiest - Recommended)

The web app is now a full Progressive Web App. Simply:

1. **Run the app locally**:
   ```bash
   npm run setup
   npm run dev
   ```

2. **Open in Chrome on Android**:
   - Navigate to `http://YOUR_IP:5173`
   - Tap the three dots ⋮ → "Add to Home screen"
   - The app will install automatically!

3. **Or deploy to GitHub Pages** (see below) and visit the URL → "Add to Home screen"

## Option 2: GitHub Pages Deployment (Free & Persistent)

### Step 1: Create GitHub Repository
```bash
# Create a new repo called "pg-manager-ai-webapp"
# Push your code
git remote add origin https://github.com/YOUR_USERNAME/pg-manager-ai-webapp.git
git branch -M main
git push -u origin main
```

### Step 2: Enable GitHub Pages
1. Go to repository → Settings → Pages
2. Source: Select "GitHub Actions" or "Deploy from a branch"
3. Build folder: `/frontend/dist` or root `/`

### Step 3: Deploy via GitHub Actions
Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v4
      
    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '20'
        
    - name: Install dependencies
      run: npm run setup
      
    - name: Build frontend
      run: npm run build --prefix frontend
      
    - name: Deploy to GitHub Pages
      uses: peaceiris/actions-gh-pages@v3
      with:
        github_token: ${{ secrets.GITHUB_TOKEN }}
        publish_dir: ./frontend/dist
        cname: pg-manager-ai.netlify.app
```

### Step 4: Access the App
After deployment, your app will be at: `https://YOUR_USERNAME.github.io/pg-manager-ai-webapp`

Users can then "Add to Home screen" from Chrome.

## Option 3: Build APK with Android Studio (Fully Native)

### Prerequisites:
- Android Studio (free download from https://developer.android.com/studio)
- Java JDK 17+ (already installed)

### Steps:

1. **Copy built files**:
```bash
cp -r frontend/dist/* android/app/src/main/assets/
cp build_icon.png android/app/src/main/res/mipmap-hdpi/
cp build_icon.png android/app/src/main/res/mipmap-mdpi/
cp build_icon.png android/app/src/main/res/mipmap-xhdpi/
cp build_icon.png android/app/src/main/res/mipmap-xxhdpi/
cp build_icon.png android/app/src/main/res/mipmap-xxxhdpi/
```

2. **Create Android Project**:
   - Open Android Studio
   - New Project → Empty Activity
   - Name: "PG Manager AI"
   - Package: `com.pgmanager`

3. **Configure build.gradle (Module: app)**:
```gradle
android {
    compileSdk 34
    
    defaultConfig {
        applicationId "com.pgmanager"
        minSdk 24
        targetSdk 34
        versionCode 1
        versionName "1.0"
        
        manifestPlaceholders = [
            APP_URL: "https://your-deployed-url.com"
        ]
    }
}

dependencies {
    implementation 'androidx.webkit:webkit:1.4.0'
}
```

4. **Build APK**:
   - Build → Build Bundle(s) / APK(s) → Build APK(s)
   - Find APK at: `app/release/app-release.apk`

## Option 4: Use WebView App Builders (Quick APKs)

### Free Tools:
1. **WebViewGold** (webviewgold.com) - One-time $20, creates APK
2. **PWA Builder** (pwabuilder.com) - Free, generates APK from URL
3. **Bubblewrap** (Google) - CLI tool for TWA (Trusted Web Activity)

### PWA Builder Steps:
1. Go to https://www.pwabuilder.com/
2. Enter your deployed URL (GitHub Pages)
3. Download the generated APK
4. Install on Android device (enable "Install unknown apps")

## Troubleshooting

### PWA Not Installing?
- Ensure HTTPS (GitHub Pages provides this automatically)
- Check Chrome DevTools → Application tab → Manifest
- Clear browser cache if needed

### App Not Loading?
- Check if backend API URL is accessible
- Verify CORS settings in backend
- Ensure all API calls work from the deployed domain

### Build Issues?
```bash
# Clean and rebuild
npm run setup
npm run build --prefix frontend
```

## App Features (All Free)
- ✅ PG/Hostel Management Dashboard
- ✅ AI Assistant "PG Buddy"
- ✅ Room & Bed Management
- ✅ Rent Collection Tracking
- ✅ Complaint System
- ✅ Visitor Management
- ✅ WhatsApp Reminders
- ✅ Multi-language Support (5 Indian languages)
- ✅ Offline support (PWA)
- ✅ Mobile-responsive design

## Deployment URLs
- GitHub Pages: Free hosting with custom domain
- Vercel: Free tier with 100GB bandwidth
- Netlify: Free tier with 100GB bandwidth
- Firebase Hosting: Free tier with 10GB storage

## Cost: $0.00 (Completely Free!)