# ThreadFlow - Testing Guide

**Last Updated:** 2025-10-18

---

## ✅ What's Ready to Test

The extension is now in a **testable state**! Here's what works:

### Working Features
1. ✅ **Extension loads** - Initializes without blocking errors
2. ✅ **Highlight detection** - Detects text selection in AI messages
3. ✅ **"Create Sub-chat" button** - Shows styled button on highlight
4. ✅ **Thread creation** - Creates thread on button click
5. ✅ **Sidebar UI** - Toggle button and sidebar panel
6. ✅ **Thread list** - Displays created threads with metadata
7. ✅ **Storage** - Persists threads to chrome.storage.local
8. ✅ **Dark mode** - Respects system preference
9. ✅ **Notifications** - Toast messages for actions

### Expected Limitations (Stubbed)
- ❌ **Message sending** - Throws "not implemented" error
- ❌ **Conversation history** - Returns empty array
- ⚠️ **Parent detection** - Uses dummy parent ID
- ⚠️ **Context extraction** - Returns empty context

---

## 🚀 How to Test

### 1. Build & Load Extension

```bash
# Build the extension
npm run build

# Load in Chrome:
# 1. Open chrome://extensions/
# 2. Enable "Developer mode" (top-right)
# 3. Click "Load unpacked"
# 4. Select the dist/ folder
```

### 2. Open ChatGPT or Gemini

Navigate to:
- ChatGPT: https://chat.openai.com or https://chatgpt.com
- Gemini: https://gemini.google.com

### 3. Check Initialization

**Open DevTools Console** (F12 or Cmd+Option+I)

**Expected logs:**
```
[ThreadFlow] Initializing ThreadFlow content script...
[ThreadFlow] Step 1/5: Initializing provider...
[chatgptProvider] Initializing ChatGPT provider...
[chatgptProvider] ChatGPT provider initialized successfully
[ThreadFlow] ✓ Provider initialized
[ThreadFlow] Step 2/5: Initializing thread controller...
[ThreadController] Initialized with 0 threads
[ThreadFlow] ✓ Thread controller initialized
[ThreadFlow] Step 3/5: Setting up highlight manager...
[HighlightManager] Initialized
[ThreadFlow] ✓ Highlight manager initialized
[ThreadFlow] Step 4/5: Setting up sidebar...
[SidebarPanel] Initialized
[ThreadFlow] ✓ Sidebar initialized
[ThreadFlow] Step 5/5: Wiring event handlers...
[ThreadFlow] ✓ Event handlers wired
[ThreadFlow] ✅ ThreadFlow initialized successfully
```

**Success indicator:**
- Green notification: "ThreadFlow is ready! Highlight text to create sub-chats."
- No red error notification

---

## 🧪 Test Cases

### Test 1: Highlight Detection ✅

**Steps:**
1. Have an AI response visible on the page
2. Click and drag to highlight at least 10 characters
3. Release mouse

**Expected:**
- Purple gradient button appears below selection
- Button text: "💬 Create Sub-chat"
- Button is centered under selection

**Console logs:**
```
[HighlightManager] (no errors)
```

**Pass criteria:** Button appears and is positioned correctly

---

### Test 2: Create Sub-chat ✅

**Steps:**
1. Highlight text (as in Test 1)
2. Click "Create Sub-chat" button

**Expected:**
- Button disappears
- Green notification: "Sub-chat created: [title]"
- Sidebar opens automatically
- New thread appears in sidebar list

**Console logs:**
```
[ThreadFlow] Creating sub-chat from highlight...
[ThreadController] Created thread: [uuid] ([title])
[ThreadController] Created sub-chat: [uuid]
[StorageManager] Saved 1 threads
[SidebarPanel] Opened
```

**Pass criteria:**
- Thread created successfully
- Sidebar shows the thread
- Title matches first ~50 chars of highlighted text

---

### Test 3: Sidebar Toggle ✅

**Steps:**
1. Look for floating purple button on right side of page
2. Click the button

**Expected:**
- Sidebar slides in from right
- Header shows "ThreadFlow"
- Thread list visible (or empty state)

**Console logs:**
```
[SidebarPanel] Opened
```

**To close:**
1. Click ✕ button in header
2. Sidebar slides out

**Console logs:**
```
[SidebarPanel] Closed
```

**Pass criteria:** Smooth animation, sidebar opens/closes

---

### Test 4: Thread List Display ✅

**Steps:**
1. Create 2-3 sub-chats (Test 2)
2. Open sidebar (Test 3)

**Expected:**
- All threads listed
- Each shows:
  - Title (truncated to ~50 chars)
  - Message count
  - Time ago ("just now", "2m ago", etc.)
- Most recent at top

**Pass criteria:** All created threads visible with correct metadata

---

### Test 5: Thread Click ✅

**Steps:**
1. Open sidebar with threads
2. Click on a thread

**Expected:**
- Thread highlighted (purple background)
- Console log: `[ThreadFlow] Thread clicked: [uuid]`
- (Nothing else happens - viewing not implemented yet)

**Pass criteria:** Visual feedback on click

---

### Test 6: Storage Persistence ✅

**Steps:**
1. Create 1-2 threads
2. Refresh the page
3. Open sidebar

**Expected:**
- Threads still visible after refresh
- Data persisted to chrome.storage.local

**To verify storage:**
```javascript
// Run in DevTools console
chrome.storage.local.get(null, (data) => {
  console.log('Storage data:', data);
});
```

**Expected output:**
```javascript
{
  threadflow_threads: { ... },
  threadflow_metadata: {
    version: 1,
    threadCount: 2,
    lastSyncedAt: 1729...
  }
}
```

**Pass criteria:** Threads persist across refreshes

---

### Test 7: Dark Mode ✅

**Steps:**
1. Enable dark mode in your OS
2. Refresh ChatGPT/Gemini page

**Expected:**
- Sidebar uses dark theme (dark gray background)
- Thread items use dark backgrounds
- Text is light colored
- Still readable

**Pass criteria:** Dark mode works, good contrast

---

### Test 8: Empty State ✅

**Steps:**
1. Clear all storage:
```javascript
chrome.storage.local.clear(() => {
  console.log('Storage cleared');
  location.reload();
});
```
2. Open sidebar

**Expected:**
- Empty state message visible
- "💬" icon
- "No threads yet. Highlight text in a message to create a sub-chat!"

**Pass criteria:** Empty state is friendly and instructive

---

## 🐛 Known Issues (Expected Failures)

### Issue 1: Message Sending Not Implemented

**When:** After creating sub-chat, try to send a message in the thread

**Expected behavior:** Error or nothing happens

**Why:** Provider.sendMessage() is stubbed
**Fix:** Planned for Phase 3.2

---

### Issue 2: No Parent Thread Detection

**When:** Creating a sub-chat

**Expected behavior:** Uses dummy parent ID (random UUID)

**Why:** Parent detection not implemented
**Fix:** Planned for Phase 3.1

---

### Issue 3: Conversation History Empty

**When:** Creating a sub-chat with context

**Expected behavior:** Context is empty, no parent messages included

**Why:** Provider.getConversationHistory() returns []
**Fix:** Planned for Phase 3.3

---

## 🔍 Debugging Tips

### Console is too noisy?

Disable debug mode:

Edit `src/content/chatgpt/content.ts` or `src/content/gemini/content.ts`:

```typescript
const threadFlow = new ContentScript({
  debug: false, // Change to false
  autoOpenSidebar: false,
});
```

Rebuild: `npm run build`

---

### Extension not loading?

1. **Check manifest paths:**
   ```bash
   ls -la dist/src/content/chatgpt/content.js
   ls -la dist/src/content/gemini/content.js
   ```

2. **Check for errors:**
   - Open `chrome://extensions/`
   - Click "Errors" button under ThreadFlow
   - Check for load errors

3. **Reload extension:**
   - Click reload icon on extension card
   - Refresh ChatGPT/Gemini page

---

### Sidebar not appearing?

1. **Check z-index:**
   - Sidebar z-index: 9999
   - Toggle button z-index: 9998
   - Should be above page content

2. **Check transform:**
   ```javascript
   // Run in console
   document.querySelector('.threadflow-sidebar').style.transform
   // Should be "translateX(0)" when open
   ```

3. **Force open:**
   ```javascript
   // Run in console after sidebar is created
   document.querySelector('.threadflow-sidebar').style.transform = 'translateX(0)';
   ```

---

### Button not showing on highlight?

1. **Check selector:**
   ```javascript
   // Run in console
   const selection = window.getSelection();
   console.log('Selected text:', selection.toString());
   console.log('Length:', selection.toString().length);
   ```
   - Must be >= 10 characters

2. **Check parent element:**
   ```javascript
   const range = selection.getRangeAt(0);
   const container = range.commonAncestorContainer;
   const element = container.nodeType === 3 ? container.parentElement : container;
   console.log('Closest message:', element.closest('[data-message-author-role="assistant"]'));
   ```
   - Must be inside AI response

---

## ✅ Test Checklist

Before reporting success, verify:

- [ ] Extension loads without errors
- [ ] Initialization completes (green notification)
- [ ] Can highlight text (>10 chars)
- [ ] "Create Sub-chat" button appears
- [ ] Can create sub-chat (button click works)
- [ ] Thread appears in sidebar
- [ ] Sidebar toggle works (open/close)
- [ ] Threads persist after refresh
- [ ] Dark mode works (if enabled)
- [ ] Empty state shows when no threads
- [ ] Multiple threads can be created
- [ ] Console has no red errors (warnings OK)

---

## 📸 What Good Looks Like

### Successful Initialization
![Expected console output with all checkmarks]

### Highlight Button
- Purple gradient button
- Centered under selection
- Smooth appearance

### Sidebar Open
- Slides from right
- ThreadFlow header with gradient
- Thread list (or empty state)
- Close button works

### Thread Item
```
┌─────────────────────────┐
│ Deep dive into neural   │ ← Title (truncated)
│ networks and...         │
│ 1 message • just now    │ ← Metadata
└─────────────────────────┘
```

---

## 🆘 Getting Help

If you encounter issues:

1. **Check console for errors** - Look for red messages
2. **Check Recent Changes in PROJECT_TRACKER.md** - Known issues listed
3. **Verify build succeeded** - Run `npm run build` again
4. **Try incognito mode** - Rule out conflicts with other extensions
5. **Check Chrome version** - Requires Chrome 100+

---

**Happy testing! 🚀**
