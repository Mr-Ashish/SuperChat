# SuperChat - Enhance Your ChatGPT Experience

> Powerful productivity features for ChatGPT conversations: Notes, Export, Summarization & Translation

SuperChat is a Chrome extension that enhances ChatGPT with essential productivity features - all powered by local AI processing for complete privacy.

## ✨ Features

### 📝 Notes & Highlights
- **Highlight text** in ChatGPT conversations
- **Attach notes** to highlights with rich formatting
- **Organize** with tags and colors
- **Search** across all your notes
- **Export** notes separately

### 📤 Advanced Export
- Export conversations to **multiple formats**: Markdown, HTML, PDF, JSON, Plain Text
- **Beautiful formatting** with syntax highlighting for code blocks
- **Batch export** all conversations at once
- **Customizable templates** for different use cases
- **Auto-export scheduling** for automatic backups

### 🤖 AI Summarization
- **Summarize long responses** using TransformersJS (runs locally in your browser)
- **Extract key points** from conversations
- **Auto-generate titles** for conversations
- **Conversation dashboard** with overview of all chats
- **100% offline** - no external API needed, privacy-first

### 🌍 AI Translation
- **Translate responses** to 20+ languages using TransformersJS
- **Auto-detect** and translate instantly
- **Side-by-side view** (original | translated)
- **Input translation** - write in your native language, translate to English
- **Custom glossary** for technical terms
- **Completely offline** after one-time model download

---

## 🚀 Quick Start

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
   - Place icon PNG files in `public/icons/` (see [ICONS_SETUP.md](ICONS_SETUP.md))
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

---

## 📁 Project Structure

```
SuperChat/
├── src/
│   ├── manifest.json           # Chrome extension configuration
│   ├── features/               # Feature modules
│   │   ├── notes/              # Notes & Highlights feature
│   │   ├── export/             # Advanced Export feature
│   │   ├── summarization/      # AI Summarization feature
│   │   └── translation/        # AI Translation feature
│   ├── background/
│   │   └── service-worker.ts   # Background service worker
│   ├── content/
│   │   ├── chatgpt/
│   │   │   ├── content.ts      # ChatGPT content script
│   │   │   ├── load-interceptor.ts
│   │   │   └── api/            # ChatGPT API integration
│   │   └── shared/
│   │       └── styles.css      # Injected styles
│   ├── popup/
│   │   ├── popup.html          # Extension popup UI
│   │   ├── popup.ts            # Popup logic
│   │   └── popup.css           # Popup styles
│   ├── storage/
│   │   └── StorageManager.ts   # Storage operations
│   ├── providers/              # Provider abstraction (ChatGPT/Gemini)
│   ├── utils/
│   │   └── logger.ts           # Logging utility
│   └── types/
│       └── index.ts            # TypeScript type definitions
├── public/
│   ├── icons/                  # Extension icons
│   └── interceptor.js          # Fetch interceptor (MAIN world)
├── archive/
│   └── SUBCHAT_FEATURE_ARCHIVE.md  # Archived SubChat feature
├── THREAD_EXTENSION_DOCS/      # Deprecated SubChat documentation
├── dist/                       # Built extension (generated)
├── CLAUDE.md                   # Project guidelines (CURRENT)
├── vite.config.ts              # Vite build configuration
├── tsconfig.json               # TypeScript configuration
└── package.json                # Dependencies and scripts
```

---

## 🛠️ Available Scripts

```bash
npm run dev         # Development build with watch mode
npm run build       # Production build (with type checking)
npm run type-check  # Run TypeScript type checking only
npm run clean       # Remove dist folder
```

---

## 🏗️ Architecture

### Technology Stack

- **Runtime**: Chrome Extension Manifest V3
- **Language**: TypeScript 5.9+
- **Build Tool**: Vite 7 (with rolldown)
- **Storage**: chrome.storage.local + chrome.storage.sync
- **AI Models**: TransformersJS (Xenova models)
  - Summarization: `Xenova/distilbart-cnn-6-6` (~200MB)
  - Translation: `Xenova/nllb-200-distilled-600M` (~600MB)
- **PDF Generation**: jsPDF
- **Archive/ZIP**: JSZip
- **Markdown**: marked
- **Sanitization**: DOMPurify

### Key Components

1. **Feature Modules** (`src/features/`)
   - Self-contained feature implementations
   - Notes, Export, Summarization, Translation
   - Each feature has its own storage, UI, and logic

2. **Provider Abstraction** (`src/providers/`)
   - Unified interface for ChatGPT and Gemini (future)
   - BaseProvider class with platform-specific implementations
   - Handles conversation extraction, metadata, auth

3. **Storage Manager** (`src/storage/`)
   - Type-safe storage operations
   - Debounced saves (2-second batching)
   - Quota monitoring
   - Data versioning for migrations

4. **Content Scripts** (`src/content/`)
   - ChatGPT-specific injections
   - Highlight management
   - DOM observation
   - Feature integration

5. **Background Service Worker** (`src/background/`)
   - Model management
   - Storage coordination
   - Cross-tab messaging

---

## 🔐 Security & Privacy

- ✅ **100% Local AI Processing**: All summarization and translation happens in your browser
- ✅ **No External APIs**: No data sent to third-party servers
- ✅ **No Analytics**: No tracking or telemetry
- ✅ **Local Storage Only**: All notes and data stored in chrome.storage.local
- ✅ **Input Sanitization**: All content sanitized with DOMPurify
- ✅ **Minimal Permissions**: Only necessary permissions requested
- ✅ **Content Security Policy**: Strict CSP enforced

### AI Model Privacy

- Models downloaded once from Hugging Face CDN (one-time)
- Cached locally after first download
- All processing happens in your browser
- No internet connection needed after model download
- Total model size: ~800MB (summarization + translation)

---

## 📋 Permissions Used

- `storage`: Save notes, conversation data, and user preferences
- `activeTab`: Access current tab when you click the extension
- `scripting`: Inject content scripts into ChatGPT pages
- `notifications`: Optional notifications for export completion

---

## 🚧 Development Status

### ✅ Completed (v0.1)
- Basic extension setup
- Content script injection
- Storage manager
- Provider abstraction
- Auth token extraction
- Conversation history extraction

### 🔨 In Progress
- Notes & Highlights feature
- Export feature
- Summarization feature
- Translation feature

### 📅 Planned
- Gemini support
- Cloud sync (optional)
- Advanced search
- Collaboration features

---

## 📖 Documentation

### Current Documentation
- **[CLAUDE.md](CLAUDE.md)** - Project guidelines, coding standards, and best practices (CURRENT)
- **[SETUP_GUIDE.md](SETUP_GUIDE.md)** - Detailed setup instructions

### Archived Documentation
- **[archive/SUBCHAT_FEATURE_ARCHIVE.md](archive/SUBCHAT_FEATURE_ARCHIVE.md)** - Archived SubChat feature documentation
- **[THREAD_EXTENSION_DOCS/](THREAD_EXTENSION_DOCS/)** - Deprecated SubChat documentation (kept for reference)

### Guides
- **[ICONS_SETUP.md](ICONS_SETUP.md)** - How to generate extension icons
- **[FETCH_INTERCEPTION_GUIDE.md](FETCH_INTERCEPTION_GUIDE.md)** - Technical guide on fetch interception

---

## 🐛 Troubleshooting

### Extension not loading
- Make sure you're loading the `dist/` folder, not the root folder
- Check Chrome DevTools console for errors
- Try running `npm run clean && npm run build`

### Content script not working
- Check if the extension has permission for the website
- Open DevTools on the page and check for errors
- Make sure you're on chat.openai.com or chatgpt.com

### TypeScript errors
- Run `npm run type-check` to see all errors
- Make sure all dependencies are installed: `npm install`

### AI models not loading
- Check browser console for download errors
- Ensure stable internet connection for first-time model download
- Models are cached after first download (~800MB total)
- Check chrome.storage quota if models fail to cache

---

## 🎯 Design Principles

1. **Privacy First**: All AI processing happens locally, no data leaves your browser
2. **Performance**: Lazy load AI models only when needed, cache aggressively
3. **Simplicity**: Clean UI that doesn't interfere with ChatGPT's interface
4. **Reliability**: Auto-save everything, never lose your notes or exports
5. **Extensibility**: Feature-based architecture for easy addition of new capabilities

---

## 🤝 Contributing

Contributions are welcome! Please:

1. Read [CLAUDE.md](CLAUDE.md) for development guidelines and coding standards
2. Follow the established patterns and architecture
3. Write tests for new features
4. Ensure TypeScript strict mode compliance
5. Test on both chat.openai.com and chatgpt.com

---

## 📜 License

MIT

---

## 🙏 Acknowledgments

- **TransformersJS** - For enabling local AI processing in the browser
- **Xenova** - For providing optimized models
- **ChatGPT** - For the amazing AI platform we're enhancing

---

## 🔄 Project Evolution

SuperChat started as "ThreadFlow" with a focus on multi-threaded conversations. Due to technical challenges with ChatGPT's API (sentinel token requirements), we pivoted to features that enhance the ChatGPT experience without requiring complex API workarounds.

**See:** [archive/SUBCHAT_FEATURE_ARCHIVE.md](archive/SUBCHAT_FEATURE_ARCHIVE.md) for the full story and technical lessons learned.

---

**Current Version:** 0.1.0
**Last Updated:** October 19, 2025
**Status:** Active Development
