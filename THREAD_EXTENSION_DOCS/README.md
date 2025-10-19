# THREAD_EXTENSION_DOCS - DEPRECATED

**⚠️ This documentation folder is DEPRECATED as of October 19, 2025**

---

## Status

The SubChat/ThreadFlow feature documented in this folder has been **deprioritized** due to technical challenges with ChatGPT's API (sentinel tokens, anti-bot protection).

The SuperChat project has **pivoted to new features** that provide better value without fighting platform restrictions.

---

## Where to Find Current Documentation

### 📄 For SubChat Archive
**See:** [archive/SUBCHAT_FEATURE_ARCHIVE.md](../archive/SUBCHAT_FEATURE_ARCHIVE.md)

This archive contains:
- Why SubChat was deprioritized
- What was built and what worked
- Technical challenges encountered
- Lessons learned
- Code preservation notes

### 📘 For Active Project Guidelines
**See:** [CLAUDE.md](../CLAUDE.md)

The project guidelines have been completely rewritten for the new feature set:
- **SuperChat** (new project name)
- 4 new core features (Notes, Export, Summarization, Translation)
- Updated tech stack (TransformersJS, jsPDF, JSZip)
- Feature-based architecture
- Current coding standards and best practices

---

## New Feature Set (Active Development)

### 1. Notes & Highlights 📝
- Highlight text in ChatGPT conversations
- Attach notes to highlights
- Organize with tags and colors
- Search across all notes

### 2. Advanced Export 📤
- Export conversations to Markdown, HTML, PDF, JSON
- Beautiful formatting with syntax highlighting
- Batch export all conversations
- Customizable templates

### 3. AI Summarization 🤖
- Summarize long responses using TransformersJS (local, privacy-first)
- Extract key points from conversations
- Auto-generate conversation titles
- No external API needed - runs in browser

### 4. AI Translation 🌍
- Translate responses to 20+ languages using TransformersJS
- Auto-detect and translate
- Side-by-side translation view
- Completely offline after model download

---

## What's in This Folder?

This folder contains the **original SubChat/ThreadFlow documentation** (~275 pages):

1. [Product Requirements](01_PRODUCT_REQUIREMENTS.md) - SubChat PRD (DEPRECATED)
2. [Technical Architecture](02_TECHNICAL_ARCHITECTURE.md) - SubChat architecture (DEPRECATED)
3. [UI/UX Specifications](03_UI_UX_SPECIFICATIONS.md) - SubChat design system (DEPRECATED)
4. [Data Models & Storage](04_DATA_MODELS_STORAGE.md) - SubChat data models (DEPRECATED)
5. [API Integration Guide](05_API_INTEGRATION_GUIDE.md) - ChatGPT/Gemini API integration (PARTIALLY RELEVANT)
6. [Development Roadmap](06_DEVELOPMENT_ROADMAP.md) - SubChat roadmap (DEPRECATED)
7. [Monetization Strategy](07_MONETIZATION_STRATEGY.md) - SubChat monetization (DEPRECATED)

**Status:** Kept for historical reference only. The provider abstraction patterns and some technical patterns may still be useful.

---

## Why Was SubChat Deprioritized?

### Technical Challenges

1. **ChatGPT API Complexity**
   - Requires sentinel tokens: `openai-sentinel-chat-requirements-token`, `openai-sentinel-proof-token`, `openai-sentinel-turnstile-token`
   - These are anti-bot protection generated dynamically
   - Reverse engineering is non-trivial and likely to break with updates

2. **Maintenance Burden**
   - ChatGPT API changes frequently
   - High risk of breaking with each update
   - Would require constant monitoring

3. **Platform Restrictions**
   - Companies like OpenAI actively prevent automation
   - Better to work with what's exposed/readable
   - Focus on enhancing existing capabilities rather than replicating them

### What We Learned

✅ **Read > Write** - Reading data (GET requests) works fine, writing (POST) is heavily protected
✅ **Value-add > Replication** - Don't try to replicate core ChatGPT functionality
✅ **API-first is risky** - Third-party extensions should work with what's exposed

---

## Migration Guide

### If You Were Building SubChat

**Stop development and pivot to new features.**

**Code to Keep:**
- Provider abstraction layer (`src/providers/`)
- Storage manager (`src/storage/`)
- Auth token extraction (`src/content/chatgpt/api/auth.ts`, `public/interceptor.js`)
- Base UI components

**Code to Archive:**
- Thread management (`src/core/ThreadController.ts`)
- SubChat UI (`src/ui/ThreadView.ts`, `src/ui/SidebarPanel.ts`)
- Conversation API client (`src/content/chatgpt/api/conversation.ts`)

**Next Steps:**
1. Review [CLAUDE.md](../CLAUDE.md) for new feature requirements
2. Review [archive/SUBCHAT_FEATURE_ARCHIVE.md](../archive/SUBCHAT_FEATURE_ARCHIVE.md) for technical lessons
3. Choose which new feature to implement first
4. Reuse relevant patterns from SubChat codebase

---

## For Historical Context

### What Was Built

The SubChat feature had significant progress:
- ✅ Complete thread management system
- ✅ Sidebar panel and thread view UI (~1000 LOC)
- ✅ Auth token extraction from ChatGPT
- ✅ Conversation history extraction
- ✅ Provider abstraction for ChatGPT and Gemini
- ❌ Sending messages via API (blocked by sentinel tokens)

### Documentation Value

While the SubChat feature is deprecated, this documentation folder contains:
- **Provider patterns** - How to integrate with ChatGPT/Gemini APIs
- **Storage patterns** - LRU caching, auto-save, data models
- **UI patterns** - Sidebar, split-view, thread cards
- **Chrome extension patterns** - Content scripts, fetch interception, CSP compliance

These patterns may be useful for implementing the new features.

---

## Questions?

- **For SubChat history:** See [archive/SUBCHAT_FEATURE_ARCHIVE.md](../archive/SUBCHAT_FEATURE_ARCHIVE.md)
- **For current project:** See [CLAUDE.md](../CLAUDE.md)
- **For implementation:** Choose a feature from the new roadmap

---

**Last Updated:** October 19, 2025
**Status:** DEPRECATED - Use [CLAUDE.md](../CLAUDE.md) for active documentation
