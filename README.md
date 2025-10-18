# ThreadFlow Chrome Extension

> Multi-threaded conversations for ChatGPT & Gemini

ThreadFlow is a Chrome extension that helps you copy and organize text snippets from your ChatGPT and Gemini conversations.

## 🚀 Current Features (MVP v0.1)

- ✅ **Text Selection on ChatGPT**: Select text in ChatGPT responses → "Copy to ThreadFlow" button appears
- ✅ **Text Selection on Gemini**: Select text in Gemini responses → "Copy to ThreadFlow" button appears
- ✅ **Persistent Storage**: All copied texts saved locally using chrome.storage.local
- ✅ **Organized View**: View all copied snippets in the extension popup
- ✅ **Platform Identification**: Know which platform each text came from
- ✅ **Quick Copy**: Copy any saved snippet to clipboard
- ✅ **Delete & Clear**: Remove individual snippets or clear all
- ✅ **Storage Stats**: Monitor how much storage you're using

## 📁 Project Structure

```
SuperChat/
├── src/
│   ├── manifest.json           # Chrome extension configuration
│   ├── background/
│   │   └── service-worker.ts   # Background service worker
│   ├── content/
│   │   ├── chatgpt/
│   │   │   └── content.ts      # ChatGPT-specific content script
│   │   ├── gemini/
│   │   │   └── content.ts      # Gemini-specific content script
│   │   └── shared/
│   │       ├── text-selector.ts # Shared text selection logic
│   │       └── styles.css      # Injected styles
│   ├── popup/
│   │   ├── popup.html          # Extension popup UI
│   │   ├── popup.ts            # Popup logic
│   │   └── popup.css           # Popup styles
│   ├── storage/
│   │   └── storage-manager.ts  # Storage operations
│   ├── utils/
│   │   └── logger.ts           # Logging utility
│   └── types/
│       └── index.ts            # TypeScript type definitions
├── public/
│   └── icons/                  # Extension icons (16, 32, 48, 128)
├── dist/                       # Built extension (generated)
├── vite.config.ts              # Vite build configuration
├── tsconfig.json               # TypeScript configuration
└── package.json                # Dependencies and scripts
```

## 🛠️ Development Setup

### Prerequisites

- Node.js 20+ or 22+
- npm 9+
- Chrome 120+

### Installation

1. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
   cd SuperChat
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Add extension icons**:
   - Place icon PNG files in `public/icons/` (see `public/icons/README.md`)
   - Required sizes: 16x16, 32x32, 48x48, 128x128

4. **Build the extension**:
   ```bash
   # Development build with watch mode
   npm run dev

   # Production build
   npm run build
   ```

5. **Load in Chrome**:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the `dist/` folder from this project

## 📝 Available Scripts

```bash
npm run dev         # Development build with watch mode
npm run build       # Production build (with type checking)
npm run type-check  # Run TypeScript type checking only
npm run clean       # Remove dist folder
```

## 🧪 Testing the Extension

### Test on ChatGPT:
1. Go to https://chat.openai.com/ or https://chatgpt.com/
2. Start a conversation
3. Select text from an AI response
4. Click the "Copy to ThreadFlow" button that appears
5. Click the ThreadFlow icon in your toolbar
6. See your copied text in the popup!

### Test on Gemini:
1. Go to https://gemini.google.com/
2. Start a conversation
3. Select text from an AI response
4. Click the "Copy to ThreadFlow" button
5. View in popup

## 🏗️ Architecture

### Technology Stack
- **Runtime**: Chrome Extension Manifest V3
- **Language**: TypeScript 5.9+
- **Build Tool**: Vite 7 (with rolldown)
- **Storage**: chrome.storage.local
- **Sanitization**: DOMPurify

### Key Components

1. **Background Service Worker** (`src/background/service-worker.ts`)
   - Handles messages from content scripts
   - Manages storage operations
   - Shows notifications

2. **Content Scripts** (`src/content/`)
   - Injected into ChatGPT and Gemini pages
   - Detect text selection
   - Show copy button
   - Send text to background worker

3. **Popup UI** (`src/popup/`)
   - Display all copied texts
   - Copy to clipboard
   - Delete items
   - Show storage stats

4. **Storage Manager** (`src/storage/storage-manager.ts`)
   - Type-safe storage operations
   - CRUD for copied texts
   - Settings management
   - Storage statistics

## 🔐 Security & Privacy

- ✅ **No server communication**: All data stored locally
- ✅ **No analytics**: No tracking or telemetry
- ✅ **Input sanitization**: All text sanitized with DOMPurify
- ✅ **Minimal permissions**: Only requests necessary permissions
- ✅ **Content Security Policy**: Strict CSP enforced

## 📋 Permissions Used

- `storage`: Save copied texts locally
- `activeTab`: Access current tab when you click the extension
- `scripting`: Inject content scripts into ChatGPT/Gemini pages

## 🚧 Roadmap

### v0.2 - Enhanced Features
- [ ] Search/filter copied texts
- [ ] Export to Markdown/JSON
- [ ] Keyboard shortcuts
- [ ] Better notifications

### v0.3 - Thread Management
- [ ] Create thread from copied text
- [ ] Link multiple snippets
- [ ] Context preservation

### v1.0 - Full ThreadFlow
- [ ] Multi-threaded conversations
- [ ] Sidebar thread panel
- [ ] Split-view mode
- [ ] Thread promotion
- [ ] Unlimited nesting

See [THREAD_EXTENSION_DOCS/](THREAD_EXTENSION_DOCS/) for complete feature specifications.

## 🐛 Troubleshooting

### Extension not loading
- Make sure you're loading the `dist/` folder, not the root folder
- Check Chrome DevTools console for errors
- Try running `npm run clean && npm run build`

### Content script not working
- Check if the extension has permission for the website
- Open DevTools on the page and check for errors
- Make sure you're on chat.openai.com or gemini.google.com

### TypeScript errors
- Run `npm run type-check` to see all errors
- Make sure all dependencies are installed: `npm install`

## 📖 Documentation

- [Product Requirements](THREAD_EXTENSION_DOCS/01_PRODUCT_REQUIREMENTS.md)
- [Technical Architecture](THREAD_EXTENSION_DOCS/02_TECHNICAL_ARCHITECTURE.md)
- [UI/UX Specifications](THREAD_EXTENSION_DOCS/03_UI_UX_SPECIFICATIONS.md)
- [Claude Code Settings](CLAUDE.md)

## 📄 License

MIT

## 🤝 Contributing

Contributions are welcome! Please read [CLAUDE.md](CLAUDE.md) for development guidelines and best practices.
