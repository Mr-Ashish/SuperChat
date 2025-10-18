# ThreadFlow Extension - Complete Setup Guide

## ✅ What We've Built

You now have a fully functional Chrome extension with:

1. **Text Selection on ChatGPT & Gemini** - Select text and copy it to the extension
2. **Persistent Storage** - All copied texts saved locally
3. **Organized Popup UI** - View and manage all your copied snippets
4. **Platform Detection** - Know whether text came from ChatGPT or Gemini
5. **Professional Architecture** - Clean, maintainable, and extensible codebase

---

## 🚀 Quick Start (5 Minutes)

### Step 1: Add Extension Icons

**You need 4 PNG icon files before building:**

- icon-16.png (16×16 pixels)
- icon-32.png (32×32 pixels)
- icon-48.png (48×48 pixels)
- icon-128.png (128×128 pixels)

**Quick Solution**: Go to https://www.favicon-generator.org/
1. Upload any image
2. Download the ZIP
3. Extract and rename files to match above names
4. Place in `/public/icons/` folder

See [ICONS_SETUP.md](ICONS_SETUP.md) for more options.

### Step 2: Build the Extension

```bash
npm run build
```

This will:
- Type-check your TypeScript
- Bundle all files
- Create the `dist/` folder with your extension

### Step 3: Load in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" toggle (top right)
3. Click "Load unpacked"
4. Select the `dist/` folder from this project
5. Done! You should see "ThreadFlow" in your extensions

### Step 4: Test It!

**Test on ChatGPT:**
1. Go to https://chat.openai.com/
2. Start a conversation
3. Select text from ChatGPT's response
4. Click "Copy to ThreadFlow" button
5. Click the ThreadFlow extension icon
6. See your copied text!

**Test on Gemini:**
1. Go to https://gemini.google.com/
2. Start a conversation
3. Select text from Gemini's response
4. Click "Copy to ThreadFlow"
5. View in popup

---

## 🛠️ Development Workflow

### During Development

```bash
# Watch mode - rebuilds on file changes
npm run dev
```

After making changes:
1. Save your file
2. Go to `chrome://extensions/`
3. Click the refresh icon on your extension
4. Test your changes

### Before Committing Code

```bash
# Type check
npm run type-check

# Full build
npm run build
```

### Clean Build

```bash
npm run clean
npm run build
```

---

## 📁 Project Structure Overview

```
SuperChat/
├── src/                        # All source code
│   ├── manifest.json          # Extension config (permissions, scripts)
│   ├── background/            # Background service worker
│   ├── content/               # Scripts injected into web pages
│   │   ├── chatgpt/          # ChatGPT-specific logic
│   │   ├── gemini/           # Gemini-specific logic
│   │   └── shared/           # Shared utilities
│   ├── popup/                 # Extension popup UI
│   ├── storage/               # Data storage layer
│   ├── utils/                 # Helper functions
│   └── types/                 # TypeScript definitions
├── public/icons/              # Extension icons
├── dist/                      # Built extension (load this in Chrome)
├── CLAUDE.md                  # Development guidelines
├── README.md                  # Project documentation
└── package.json               # Dependencies and scripts
```

---

## 🎯 How It Works

### Architecture Flow:

```
User selects text on ChatGPT/Gemini
         ↓
Content Script detects selection
         ↓
Shows "Copy to ThreadFlow" button
         ↓
User clicks button
         ↓
Content Script sends message to Background Worker
         ↓
Background Worker saves to chrome.storage.local
         ↓
User clicks extension icon
         ↓
Popup loads and displays all copied texts
```

### Key Components:

1. **Content Scripts** (`src/content/`)
   - Injected into ChatGPT and Gemini pages
   - Listen for text selection
   - Show copy button
   - Send text to background

2. **Background Worker** (`src/background/service-worker.ts`)
   - Receives messages from content scripts
   - Manages storage operations
   - Coordinates between components

3. **Storage Manager** (`src/storage/storage-manager.ts`)
   - Handles all chrome.storage operations
   - Type-safe storage interface
   - CRUD operations for copied texts

4. **Popup UI** (`src/popup/`)
   - Shows all copied texts
   - Copy to clipboard functionality
   - Delete individual items or clear all

---

## 🔧 Common Issues & Solutions

### "Extension failed to load"
- **Solution**: Make sure you're loading the `dist/` folder, not the root project folder
- Run `npm run build` first to create the dist folder

### "Copy button doesn't appear"
- **Solution**: Check that you're selecting text from the AI's response, not your own messages
- Only works on chat.openai.com, chatgpt.com, and gemini.google.com

### TypeScript errors during build
- **Solution**: Run `npm run type-check` to see detailed errors
- Make sure all dependencies are installed: `npm install`

### Icons not showing
- **Solution**: Add PNG icon files to `public/icons/` before building
- See [ICONS_SETUP.md](ICONS_SETUP.md)

### "Background service worker failed to load"
- **Solution**: Check Chrome DevTools for the service worker:
  - Go to `chrome://extensions/`
  - Click "Service Worker" link under your extension
  - Check console for errors

---

## 📝 Next Steps

### Immediate Improvements:
- [ ] Add search/filter for copied texts
- [ ] Implement export to Markdown/JSON
- [ ] Add keyboard shortcuts
- [ ] Improve notifications

### Future Features (ThreadFlow Vision):
- [ ] Multi-threaded conversations
- [ ] Sidebar thread panel
- [ ] Split-view mode
- [ ] Thread promotion and nesting
- [ ] Context-aware sub-chats

See [THREAD_EXTENSION_DOCS/](THREAD_EXTENSION_DOCS/) for complete feature specs.

---

## 📚 Additional Resources

- [README.md](README.md) - Complete project documentation
- [CLAUDE.md](CLAUDE.md) - Development best practices
- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/mv3/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

---

## 🎉 You're All Set!

Your extension is now ready to use. Start copying text from ChatGPT and Gemini conversations and see them organized in the popup.

**Need help?** Check the documentation or open an issue on GitHub.

Happy coding! 🚀
