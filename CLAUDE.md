# SuperChat Chrome Extension - Project Guidelines

## Project Overview

**SuperChat** is a Chrome extension that enhances the ChatGPT experience with powerful productivity features. It focuses on helping users capture insights, export conversations, and leverage local AI for summarization and translation.

### Core Features (Active Development)

1. **Notes & Highlights** 📝
   - Highlight text in ChatGPT conversations
   - Attach notes to highlights
   - Organize notes with tags and colors
   - Search across all notes
   - Export notes separately

2. **Advanced Export** 📤
   - Export conversations to multiple formats (Markdown, HTML, PDF, JSON, Plain Text)
   - Beautiful formatting with syntax highlighting
   - Batch export all conversations
   - Auto-export scheduling
   - Customizable templates

3. **AI Summarization** 🤖
   - Summarize long responses using TransformersJS (local, privacy-first)
   - Extract key points from conversations
   - Auto-generate conversation titles
   - Conversation overview dashboard
   - No external API needed - runs in browser

4. **AI Translation** 🌍
   - Translate responses to 20+ languages using TransformersJS
   - Auto-detect and translate
   - Side-by-side translation view
   - Input translation (native language → English)
   - Custom glossary for technical terms
   - Completely offline after model download

### Deprioritized Features

- **SubChat/Multi-threading** - Archived due to ChatGPT API complexity
  - See [archive/SUBCHAT_FEATURE_ARCHIVE.md](archive/SUBCHAT_FEATURE_ARCHIVE.md) for details

### Technology Stack

- **Runtime**: Chrome Extension Manifest V3
- **Language**: TypeScript 5.0+
- **Build Tool**: Vite 5.x
- **Styling**: Vanilla CSS (no framework overhead)
- **Storage**: chrome.storage.local + chrome.storage.sync
- **AI Models**: TransformersJS (Xenova models)
  - Summarization: `Xenova/distilbart-cnn-6-6` (~200MB)
  - Translation: `Xenova/nllb-200-distilled-600M` (~600MB)
- **PDF Generation**: jsPDF
- **Archive/ZIP**: JSZip
- **Testing**: Vitest + Playwright

---

## Chrome Extension Best Practices (Manifest V3)

### Security Requirements

1. **Content Security Policy**: Strict CSP enforcement, no eval() or inline scripts
2. **Input Sanitization**: Always use DOMPurify for user/AI content before rendering
3. **XSS Prevention**: Use textContent over innerHTML for unsanitized data
4. **Data Privacy**: All AI processing happens locally (no external APIs)
5. **Minimal Permissions**: Request only necessary permissions in manifest
6. **HTTPS Only**: All network calls must use HTTPS

### Performance Standards

| Operation | Target | Critical | Notes |
|-----------|--------|----------|-------|
| Highlight creation | <50ms | <100ms | DOM manipulation |
| Note save | <100ms | <200ms | chrome.storage.local |
| Export generation | <2s | <5s | For 100-message conversation |
| Summarization | <3s | <10s | ~1000 words, first run slower |
| Translation | <2s | <8s | ~500 words, first run slower |
| Memory usage | <80MB | <150MB | Including loaded models |
| Bundle size | <3MB | <5MB | Excluding AI models |

### Storage Strategy

- **chrome.storage.local** (unlimited): Notes, conversation data, export cache
- **chrome.storage.sync** (100KB): User preferences, settings
- **IndexedDB** (if needed): Large AI models cache
- **Debounced Saves**: Batch writes every 2 seconds
- **Quota Monitoring**: Warn at 80%, block at 95%

### Content Script Patterns

- Inject at `document_idle` for most features (no need for `document_start`)
- Use MutationObserver for DOM changes (ChatGPT re-renders frequently)
- Implement cleanup on page navigation
- Lazy load AI models (only when user triggers feature)
- Use CSS containment for injected UI

---

## Architecture Patterns

### Feature-Based Organization

```typescript
// Each feature is self-contained
interface Feature {
  name: string;
  initialize(): Promise<void>;
  cleanup(): void;
  isEnabled(): boolean;
}

class NotesFeature implements Feature {
  name = 'notes';
  async initialize() { /* Setup highlight manager, storage */ }
  cleanup() { /* Remove listeners */ }
  isEnabled() { /* Check user settings */ }
}
```

### Data Models

#### Notes
```typescript
interface Note {
  id: UUID;
  conversationId: string;
  messageId: string;
  highlightedText: string;
  noteContent: string;
  startOffset: number;
  endOffset: number;
  color: 'yellow' | 'green' | 'blue' | 'pink';
  tags: string[];
  createdAt: number;
  updatedAt: number;
}
```

#### Export
```typescript
interface ConversationData {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  model: string;
  messages: ExportMessage[];
}

interface ExportMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  isCode: boolean;
  language?: string;
}
```

### Error Handling

- Wrap all async operations in try-catch
- Show user-friendly error messages with recovery actions
- Log errors to console for debugging
- Handle model loading failures gracefully
- Provide offline fallbacks

---

## Coding Standards

### TypeScript Requirements

- **Strict mode**: Enabled in tsconfig.json
- **No any**: Use `unknown` instead, then type-narrow
- **Explicit return types**: For all public functions
- **Interfaces**: For all data structures
- **Readonly**: For immutable data

### File Organization

```
/src
  /features/              # Feature modules
    /notes/
      NoteManager.ts
      HighlightRenderer.ts
      NoteModal.ts
      storage.ts
      types.ts
    /export/
      ExportManager.ts
      ConversationExtractor.ts
      exporters/
        MarkdownExporter.ts
        HTMLExporter.ts
        PDFExporter.ts
      types.ts
    /summarization/
      SummarizationService.ts
      SummarizationCache.ts
      types.ts
    /translation/
      TranslationService.ts
      AutoTranslator.ts
      types.ts
  /content/               # Content scripts
    chatgpt/
      content.ts
    shared/
      styles.css
  /background/            # Service worker
    service-worker.ts
  /popup/                 # Extension popup
    popup.ts
    popup.html
  /storage/               # Storage utilities
    StorageManager.ts
  /utils/                 # Shared utilities
    logger.ts
    dom.ts
  /types/                 # Shared types
    index.ts
```

### Naming Conventions

- **Classes**: PascalCase (NoteManager, ExportManager)
- **Functions**: camelCase (createNote, exportConversation)
- **Constants**: UPPER_SNAKE_CASE (MAX_NOTE_LENGTH, DEFAULT_COLOR)
- **Private members**: prefix with _ (_cache, _model)
- **Interfaces**: PascalCase (Note, ExportOptions)

### Comments

- JSDoc for all public APIs
- Inline comments for complex logic only
- TODO with context: `// TODO: Add support for code blocks in notes`
- FIXME for known issues that need addressing

---

## Feature-Specific Guidelines

### Notes Feature

**UI Principles:**
- Highlights must be subtle (don't interfere with reading)
- Use opacity/transparency for highlight colors
- Popover appears on click, not hover
- Sidebar should be collapsible

**Technical Constraints:**
- Store character offsets, not DOM references
- Re-apply highlights on MutationObserver events
- Limit to 1000 notes per conversation (performance)
- Index notes for fast search

### Export Feature

**Format Priorities:**
1. Markdown (most requested)
2. PDF (for sharing)
3. JSON (for developers)
4. HTML (for embedding)

**Quality Requirements:**
- Syntax highlighting for code blocks
- Preserve message order
- Include metadata (date, model)
- Handle images and attachments

### Summarization Feature

**Model Guidelines:**
- Use `Xenova/distilbart-cnn-6-6` (best size/quality tradeoff)
- Cache model in chrome.storage.local or IndexedDB
- Show download progress on first use
- Limit input to 1024 tokens (model constraint)
- Split long texts into chunks

**UX Requirements:**
- Show loading indicator during summarization
- Allow copying summary
- Option to insert summary as note
- Cache summaries (avoid re-processing)

### Translation Feature

**Model Guidelines:**
- Use `Xenova/nllb-200-distilled-600M`
- Support top 20 languages initially
- Auto-detect source language when possible
- Show model download progress (one-time ~600MB)

**UX Requirements:**
- Side-by-side view (original | translated)
- One-click copy translated text
- Remember user's preferred target language
- Show translation in popover or modal

---

## Development Workflow

### Before Coding

1. Check if feature requires new permissions
2. Estimate model size for AI features
3. Review existing storage patterns
4. Consider performance implications

### During Coding

1. Follow TypeScript strict mode
2. Test with real ChatGPT conversations
3. Use console.log for debugging (remove before commit)
4. Check memory usage with Chrome DevTools

### After Coding

1. Run TypeScript type check (no errors)
2. Test all user flows manually
3. Check bundle size (`npm run build`)
4. Test on both chat.openai.com and chatgpt.com
5. Update documentation if needed

---

## Testing Requirements

### Manual Testing Checklist

**Notes:**
- [ ] Highlight text in user messages
- [ ] Highlight text in assistant messages
- [ ] Edit note
- [ ] Delete note
- [ ] Search notes
- [ ] Export notes

**Export:**
- [ ] Export to Markdown
- [ ] Export to PDF
- [ ] Export to JSON
- [ ] Batch export (multiple conversations)
- [ ] Verify syntax highlighting in code blocks

**Summarization:**
- [ ] Summarize short response (<500 words)
- [ ] Summarize long response (>1000 words)
- [ ] Extract key points
- [ ] Cache works (second summarization is instant)

**Translation:**
- [ ] Translate to Spanish
- [ ] Translate to Japanese (non-Latin script)
- [ ] Side-by-side view works
- [ ] Copy translated text
- [ ] Auto-detect language

### Performance Testing

- Monitor memory usage (should stay under 150MB)
- Test with 100+ note conversation
- Test export with 500+ message conversation
- Test model loading on slow connection

---

## Deployment Checklist

### Pre-Deployment

- [ ] Version bump in manifest.json and package.json
- [ ] All manual tests passing
- [ ] Bundle size < 5MB
- [ ] No console.log in production code
- [ ] Update CHANGELOG.md

### Build

- [ ] Production build: `npm run build`
- [ ] Verify AI models are excluded from bundle (loaded separately)
- [ ] CSP verified in manifest.json
- [ ] Test in Chrome (load unpacked extension)

### Submission

- [ ] Create .zip package (exclude node_modules, src/)
- [ ] Screenshots prepared (1280x800, 640x400)
- [ ] Store listing copy ready
- [ ] Privacy policy updated (mention local AI processing)
- [ ] Submit to Chrome Web Store

---

## Common Pitfalls to Avoid

1. ❌ Using eval() or Function() constructor (CSP violation)
2. ❌ Using localStorage (use chrome.storage API)
3. ❌ Polling DOM for changes (use MutationObserver)
4. ❌ Loading AI models on every page load (lazy load on demand)
5. ❌ Not caching AI model outputs
6. ❌ Using innerHTML with unsanitized content
7. ❌ Not handling model download failures
8. ❌ Hardcoding ChatGPT DOM selectors (they change!)
9. ❌ Forgetting to test on chatgpt.com (not just chat.openai.com)
10. ❌ Including AI models in extension bundle (too large)

---

## Performance Optimization Tips

### AI Models
- Lazy load models (only when user clicks feature)
- Cache model outputs to avoid reprocessing
- Show progress bar during model download
- Use Web Workers for heavy processing (if needed)

### DOM Manipulation
- Batch DOM updates
- Use DocumentFragment for multiple inserts
- Debounce highlight re-rendering
- Virtual scrolling for large note lists

### Storage
- Debounce saves (2 second delay)
- Batch write operations
- Use compression for large exports
- Clear old cache periodically

---

## Dependencies

```json
{
  "dependencies": {
    "@xenova/transformers": "^2.10.0",
    "jspdf": "^2.5.1",
    "jszip": "^3.10.1",
    "marked": "^11.1.0",
    "dompurify": "^3.0.8"
  },
  "devDependencies": {
    "typescript": "^5.3.3",
    "vite": "^5.0.11",
    "vite-plugin-web-extension": "^4.1.2",
    "vitest": "^1.1.3"
  }
}
```

---

## Documentation References

- **SubChat Archive**: [archive/SUBCHAT_FEATURE_ARCHIVE.md](archive/SUBCHAT_FEATURE_ARCHIVE.md)
- **Fetch Interception**: [FETCH_INTERCEPTION_GUIDE.md](FETCH_INTERCEPTION_GUIDE.md) *(legacy, for reference)*
- **Project Tracker**: [PROJECT_TRACKER.md](PROJECT_TRACKER.md)
- **Setup Guide**: [SETUP_GUIDE.md](SETUP_GUIDE.md)

---

## When in Doubt

1. **Security**: If unsure, sanitize input and avoid innerHTML
2. **Performance**: If unsure, lazy load and cache
3. **UX**: If unsure, follow ChatGPT's existing patterns
4. **Storage**: If unsure, use chrome.storage.local
5. **AI Models**: If unsure, show download progress and cache aggressively
6. **Testing**: If unsure, test on both chat.openai.com and chatgpt.com

---

## Privacy & Security Notes

**User Data:**
- All notes stored locally (chrome.storage.local)
- No data sent to external servers
- AI models run entirely in browser (TransformersJS)
- Exports contain only user's own conversations

**Model Downloads:**
- Models downloaded from Hugging Face CDN (one-time)
- Cached locally after first download
- User can delete models to free space
- Total model size: ~800MB (summarization + translation)

---

This document ensures consistent development practices for SuperChat's feature set.

**Last Updated:** October 19, 2025
**Version:** 2.0 (Post-SubChat Pivot)
