# ThreadFlow Chrome Extension - Project Guidelines

## Project Overview

**ThreadFlow** is a Chrome extension that enables multi-threaded conversations within ChatGPT and Gemini. Users can highlight text in AI responses to create focused sub-conversations while maintaining full context.

### Key Features
- Text highlighting to create context-aware sub-chats
- Sidebar thread panel for managing multiple sub-conversations
- Split-view mode for parallel conversation viewing
- Thread promotion and unlimited nested threading
- Auto-save with chrome.storage.local
- Dual provider support (ChatGPT + Gemini)
- Export to Markdown/JSON with hierarchy preservation

### Technology Stack
- **Runtime**: Chrome Extension Manifest V3
- **Language**: TypeScript 5.0+
- **Build Tool**: Vite 5.x
- **Framework**: React 18.x (or Vanilla JS + Web Components)
- **State**: Redux Toolkit 2.x
- **Styling**: Tailwind CSS 3.x
- **Storage**: chrome.storage.local
- **Testing**: Vitest + Playwright

---

## Chrome Extension Best Practices (Manifest V3)

### Security Requirements
1. **Content Security Policy**: Strict CSP enforcement, no eval() or inline scripts
2. **Input Sanitization**: Always use DOMPurify for user/AI content before rendering
3. **XSS Prevention**: Use textContent over innerHTML for unsanitized data
4. **Token Security**: Store auth tokens only in chrome.storage.sync (Chrome encrypts)
5. **Minimal Permissions**: Request only necessary permissions in manifest
6. **HTTPS Only**: All API calls must use HTTPS

### Performance Standards
- **Thread Creation**: < 300ms target, < 500ms critical
- **Auto-save**: < 100ms, debounced to 2 seconds minimum
- **Split-view Transition**: < 250ms with smooth animation
- **Memory Usage**: < 50MB normal, < 100MB critical
- **Bundle Size**: < 2MB total
- **Lazy Loading**: Load threads on-demand, not all at once
- **Virtual Scrolling**: For message lists > 50 messages
- **LRU Cache**: Keep 10 most recent threads in memory

### Storage Strategy
- **Primary Storage**: chrome.storage.local (unlimited quota)
- **Sync Storage**: chrome.storage.sync for user preferences only
- **Debounced Saves**: Batch writes every 2 seconds
- **Quota Monitoring**: Warn at 80%, block at 95%
- **Data Versioning**: Include version in storage schema for migrations

### Content Script Patterns
- Inject at `document_start` for early API interception
- Use MutationObserver for DOM changes (not polling)
- Implement cleanup on page navigation
- Minimize content script size (lazy load features)
- Use CSS containment for injected UI

---

## Architecture Patterns

### Provider Abstraction
Implement unified interface for ChatGPT and Gemini:
```typescript
interface AIProvider {
  name: 'chatgpt' | 'gemini';
  initialize(): Promise<void>;
  sendMessage(threadId: string, message: string): Promise<void>;
  getConversationHistory(): Promise<Message[]>;
  getAuthToken(): Promise<string>;
}
```

Use factory pattern for instantiation:
```typescript
class ProviderFactory {
  static detect(): 'chatgpt' | 'gemini';
  static create(name: 'chatgpt' | 'gemini'): AIProvider;
}
```

### State Management (Redux Toolkit)
```typescript
interface RootState {
  threads: ThreadsState;    // Thread data and hierarchy
  ui: UIState;              // UI state (sidebar, split-view)
  settings: SettingsState;  // User preferences
}
```

### Error Handling
- Wrap all async operations in try-catch
- Implement retry logic with exponential backoff
- Show user-friendly error messages with recovery actions
- Log errors to background service worker for debugging
- Handle network failures gracefully

---

## Coding Standards

### TypeScript Requirements
- **Strict mode**: Enabled in tsconfig.json
- **No any**: Use `unknown` instead, then type-narrow
- **Explicit return types**: For all public functions
- **Interfaces**: For all data structures
- **Readonly**: For immutable data
- **Enums**: Prefer over string unions for fixed sets

### File Organization
```
/src
  /background/          # Service worker
  /content/            # Content scripts
    /chatgpt/          # ChatGPT-specific
    /gemini/           # Gemini-specific
  /core/               # Business logic
    ThreadController.ts
    ContextExtractor.ts
  /ui/                 # UI components
    UIManager.ts
    SidebarPanel.ts
  /storage/            # Persistence
    StorageManager.ts
  /providers/          # Provider abstraction
    Provider.ts
    ChatGPTProvider.ts
    GeminiProvider.ts
  /store/              # Redux store
  /utils/              # Utilities
  /types/              # Type definitions
```

### Naming Conventions
- **Classes**: PascalCase (ThreadController, StorageManager)
- **Functions**: camelCase (createSubchat, saveThread)
- **Constants**: UPPER_SNAKE_CASE (MAX_DEPTH, SAVE_DELAY)
- **Private members**: prefix with _ (_cache, _saveQueue)
- **Interfaces**: PascalCase (Thread, Message, Provider)

### Comments
- JSDoc for all public APIs
- Inline comments for complex logic only
- TODO with assignee: `// TODO(@username): Description`
- FIXME for known issues that need addressing

---

## Project-Specific Rules

### Thread Hierarchy
- **Thread IDs**: Always use `crypto.randomUUID()`
- **Maximum Depth**: Unlimited, but warn at 5+ levels
- **Bidirectional References**: Store both parent and child IDs
- **Promotion**: Update entire hierarchy when promoting sub-chat

### Context Extraction
- Include conversation history up to highlight point
- Summarize if context exceeds 2000 tokens
- Add system message explaining sub-chat focus
- Never redundantly re-explain previously covered topics

### UI Consistency
- **Identical UX**: Same on ChatGPT and Gemini
- **Sidebar Width**: 350px (default), 300-400px responsive
- **Split-view Ratio**: 55% parent / 45% sub-chat
- **Animation Duration**: 250ms standard, 150ms fast, 400ms slow
- **Color Palette**: Follow design system in docs
- **Accessibility**: WCAG 2.1 Level AA compliance

### Storage Patterns
- **Auto-save**: Debounce to 2 seconds, batch writes
- **Hierarchy**: Store in separate index for fast lookups
- **Compression**: Consider for large threads (> 500 messages)
- **Export**: Provide both JSON (data) and Markdown (readable)

### Provider Detection
```typescript
const hostname = window.location.hostname;
if (hostname.includes('chat.openai.com')) return 'chatgpt';
if (hostname.includes('gemini.google.com')) return 'gemini';
throw new Error('Unsupported platform');
```

---

## Development Workflow

### Before Coding
1. Review relevant documentation (THREAD_EXTENSION_DOCS/)
2. Check existing patterns for similar functionality
3. Verify minimal permissions in manifest
4. Consider performance and security implications

### During Coding
1. Follow TypeScript strict mode (no errors)
2. Implement error boundaries for all async operations
3. Test on both ChatGPT and Gemini continuously
4. Use console.log for debugging (remove before commit)
5. Check for memory leaks (Chrome DevTools Memory profiler)

### After Coding
1. Run ESLint and fix all warnings
2. Run TypeScript type check (no errors)
3. Write/update unit tests (target 80% coverage)
4. Manual testing on both platforms
5. Performance profiling for critical paths
6. Update documentation if architecture changed

---

## Testing Requirements

### Unit Tests (Vitest)
- **Coverage Goal**: 80%+
- **Test Files**: Co-located with source (*.test.ts)
- **Focus Areas**: Business logic, storage operations, context extraction

### E2E Tests (Playwright)
- **Critical Flows**:
  - Create sub-chat from highlight
  - Expand to split-view
  - Send message in sub-chat
  - Promote sub-chat to parent
  - Export thread hierarchy
- **Both Platforms**: Test on ChatGPT and Gemini

### Performance Tests
- Thread creation < 300ms
- Storage save < 100ms
- Split-view transition < 250ms
- Export (100 threads) < 1s

---

## Deployment Checklist

### Pre-Deployment
- [ ] Version bump in manifest.json and package.json
- [ ] All tests passing (unit + E2E)
- [ ] Manual testing on both ChatGPT and Gemini
- [ ] Performance profiling completed
- [ ] Security audit (no XSS, proper CSP, sanitization)
- [ ] Bundle size < 2MB
- [ ] No console.log in production code

### Build
- [ ] Production build: `npm run build`
- [ ] Verify no source maps in dist/
- [ ] CSP verified in manifest.json
- [ ] All dependencies production-ready

### Submission
- [ ] Create .zip package
- [ ] Screenshots prepared (1280x800, 640x400)
- [ ] Store listing copy ready
- [ ] Privacy policy updated
- [ ] Submit to Chrome Web Store

---

## Common Pitfalls to Avoid

1. ❌ Using eval() or Function() constructor (CSP violation)
2. ❌ Using localStorage (use chrome.storage API)
3. ❌ Polling DOM for changes (use MutationObserver)
4. ❌ Blocking main thread (use Web Workers for heavy work)
5. ❌ Ignoring storage quota limits
6. ❌ Using innerHTML with unsanitized content
7. ❌ Not cleaning up event listeners on navigation
8. ❌ Hardcoding selectors without fallbacks
9. ❌ Not handling API version changes
10. ❌ Forgetting to test on both platforms

---

## Documentation References

Complete implementation details in project docs:
- **Product Requirements**: [01_PRODUCT_REQUIREMENTS.md](THREAD_EXTENSION_DOCS/01_PRODUCT_REQUIREMENTS.md)
- **Technical Architecture**: [02_TECHNICAL_ARCHITECTURE.md](THREAD_EXTENSION_DOCS/02_TECHNICAL_ARCHITECTURE.md)
- **UI/UX Specifications**: [03_UI_UX_SPECIFICATIONS.md](THREAD_EXTENSION_DOCS/03_UI_UX_SPECIFICATIONS.md)
- **Data Models**: [04_DATA_MODELS_STORAGE.md](THREAD_EXTENSION_DOCS/04_DATA_MODELS_STORAGE.md)
- **API Integration**: [05_API_INTEGRATION_GUIDE.md](THREAD_EXTENSION_DOCS/05_API_INTEGRATION_GUIDE.md)
- **Development Roadmap**: [06_DEVELOPMENT_ROADMAP.md](THREAD_EXTENSION_DOCS/06_DEVELOPMENT_ROADMAP.md)
- **Monetization**: [07_MONETIZATION_STRATEGY.md](THREAD_EXTENSION_DOCS/07_MONETIZATION_STRATEGY.md)

---

## Performance Benchmarks

| Operation | Target | Critical | Notes |
|-----------|--------|----------|-------|
| Thread creation | <300ms | <500ms | In-memory only |
| Storage save | <100ms | <200ms | Debounced 2s |
| Message render | <16ms | <33ms | 60fps target |
| Split-view transition | 250ms | 400ms | With animation |
| Export (100 threads) | <1s | <2s | JSON or Markdown |
| Memory usage | <50MB | <100MB | Total extension |

---

## Accessibility Requirements (WCAG 2.1 Level AA)

### Mandatory
- Color contrast: 4.5:1 for text, 3:1 for UI elements
- Keyboard navigation: All features accessible via keyboard
- ARIA labels: On all interactive elements
- Focus indicators: Visible and high contrast
- Screen reader: Descriptive announcements for dynamic changes

### Implementation
```html
<div
  role="button"
  tabindex="0"
  aria-label="Sub-chat: Deep dive, 3 messages, 5 minutes ago"
  aria-pressed="false"
>
```

### Media Queries
```css
@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.01ms !important; }
}

@media (prefers-contrast: high) {
  .thread-card { border: 2px solid currentColor; }
}
```

---

## When in Doubt

1. **Security**: If unsure, sanitize input and avoid innerHTML
2. **Performance**: If unsure, lazy load and debounce
3. **UX**: If unsure, follow ChatGPT's existing patterns
4. **Storage**: If unsure, use chrome.storage.local (not localStorage)
5. **Manifest**: If unsure, request minimal permissions
6. **Testing**: If unsure, test on both ChatGPT and Gemini
7. **Documentation**: If unsure, refer to THREAD_EXTENSION_DOCS/

---

This document ensures Claude Code applies Chrome extension best practices and ThreadFlow-specific requirements consistently throughout development.
