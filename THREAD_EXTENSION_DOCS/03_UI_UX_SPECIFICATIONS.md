# UI/UX Specifications
## ThreadFlow - Multi-Threaded Chat Extension

**Version:** 1.0
**Date:** October 16, 2025

---

## Table of Contents
1. [Design Principles](#design-principles)
2. [User Flows](#user-flows)
3. [Component Specifications](#component-specifications)
4. [Interaction Patterns](#interaction-patterns)
5. [Visual Design System](#visual-design-system)
6. [Wireframes](#wireframes)
7. [Responsive Behavior](#responsive-behavior)
8. [Accessibility](#accessibility)

---

## Design Principles

### Core Principles

1. **Non-Intrusive**
   - Extension enhances, doesn't replace
   - Original ChatGPT/Gemini UI remains functional
   - Users can disable sidebar anytime
   - Minimal visual clutter

2. **Intuitive Hierarchy**
   - Clear parent-child relationships
   - Visual connections between threads
   - Easy navigation between levels
   - Consistent depth indicators

3. **Context Preservation**
   - Always show where you are in hierarchy
   - Origin points clearly marked
   - Breadcrumb navigation
   - Visual memory aids

4. **Responsive Feedback**
   - Immediate visual confirmation
   - Smooth animations (<300ms)
   - Loading states for async operations
   - Error messages are helpful

5. **Consistent Experience**
   - Identical UI on ChatGPT and Gemini
   - Predictable interactions
   - Familiar patterns
   - Cross-platform consistency

---

## User Flows

### Flow 1: First Time User - Creating First Sub-chat

```
┌─────────────────────────────────────────────┐
│ 1. User Reading AI Response                 │
│    [Highlight interesting text]             │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│ 2. Selection Detected                        │
│    ┌───────────────────┐                    │
│    │ Create Sub-chat ↗ │ ← Button appears   │
│    └───────────────────┘                    │
└──────────────┬──────────────────────────────┘
               │ Click
               ▼
┌─────────────────────────────────────────────┐
│ 3. Sidebar Slides In (First Time)           │
│    ┌─────────────────────┐                  │
│    │ 💡 Onboarding Tip   │                  │
│    │ Sub-chats help you  │                  │
│    │ explore topics...   │                  │
│    │ [Got it!]           │                  │
│    └─────────────────────┘                  │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│ 4. First Sub-chat Card Created               │
│    ┌─────────────────────┐                  │
│    │ 🔗 [Title...]       │                  │
│    │ └─ 0 messages       │                  │
│    │ Click to expand →   │                  │
│    └─────────────────────┘                  │
│    ↑ Dotted line to origin                  │
└──────────────┬──────────────────────────────┘
               │ Click
               ▼
┌─────────────────────────────────────────────┐
│ 5. Split View Activated                      │
│    ┌──────────┬──────────────────┐          │
│    │ Parent   │ Sub-chat         │          │
│    │ (dimmed) │ [Input ready]    │          │
│    └──────────┴──────────────────┘          │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│ 6. User Continues Conversation              │
│    Types message, AI responds                │
│    Auto-saves every 2 seconds               │
└─────────────────────────────────────────────┘
```

### Flow 2: Power User - Creating Nested Sub-chats

```
State: User in expanded sub-chat view

┌─────────────────────────────────────────────┐
│ 1. Promote Sub-chat to Parent               │
│    Click "Make Parent" button               │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│ 2. View Transforms                           │
│    - Sub-chat becomes full-screen           │
│    - Previous parent moves to sidebar       │
│    - Breadcrumb: Original > Current         │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│ 3. Create New Sub-chat from Promoted Thread │
│    Highlight text in new parent             │
│    Repeat creation flow                     │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│ 4. Hierarchy Now 3 Levels Deep               │
│    Grandparent > Parent > Child             │
│    All accessible via breadcrumb/sidebar    │
└─────────────────────────────────────────────┘
```

### Flow 3: Switching Between Multiple Sub-chats

```
State: Parent thread with 3 sub-chats in sidebar

┌─────────────────────────────────────────────┐
│ Sidebar                                      │
│ ┌─────────────────────┐                     │
│ │ 🔗 Sub-chat A       │ ← Currently expanded│
│ │ └─ 5 messages       │                     │
│ └─────────────────────┘                     │
│ ┌─────────────────────┐                     │
│ │ 🔗 Sub-chat B       │ ← Click this       │
│ │ └─ 3 messages       │                     │
│ └─────────────────────┘                     │
│ ┌─────────────────────┐                     │
│ │ 🔗 Sub-chat C       │                     │
│ │ └─ 1 message        │                     │
│ └─────────────────────┘                     │
└──────────────┬──────────────────────────────┘
               │ Click Sub-chat B
               ▼
┌─────────────────────────────────────────────┐
│ Animation Sequence:                          │
│ 1. Sub-chat A slides right (minimize)       │
│ 2. Sub-chat B slides left (expand)          │
│ 3. Parent origin highlight updates          │
│ Duration: 250ms ease-in-out                 │
└──────────────┬──────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────┐
│ Result: Sub-chat B now active                │
│ - Split view shows Parent | Sub-chat B      │
│ - Previous sub-chat A minimized             │
│ - Can continue conversation in B            │
└─────────────────────────────────────────────┘
```

---

## Component Specifications

### 1. Selection Button

**Appearance:**
```
┌──────────────────────┐
│ Create Sub-chat ↗   │
└──────────────────────┘
```

**Specs:**
- **Position:** Float 10px below text selection
- **Size:** Auto-width × 36px height
- **Colors:**
  - Background: `#3B82F6` (blue)
  - Text: `#FFFFFF`
  - Hover: `#2563EB` (darker blue)
  - Shadow: `0 2px 8px rgba(0, 0, 0, 0.15)`
- **Typography:**
  - Font: System font stack
  - Size: 14px
  - Weight: 500
- **Animation:**
  - Fade in: 150ms
  - Scale on hover: 1.02
- **States:**
  - Default
  - Hover
  - Active (clicked)
  - Loading (after click)

**Positioning Logic:**
```typescript
function getButtonPosition(selection: Selection): Position {
  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  return {
    x: rect.left + (rect.width / 2) - 80, // Center horizontally
    y: rect.bottom + window.scrollY + 10   // 10px below
  };
}
```

---

### 2. Sidebar Panel

**Collapsed State:**
```
[←] ← Only collapse button visible
```

**Expanded State:**
```
┌──────────────────────────────┐
│ Sub-chats              [←]   │ ← Header
├──────────────────────────────┤
│ ┌──────────────────────────┐ │
│ │ 🔗 Deep dive into...     │ │ ← Thread card
│ │ └─ 3 messages • 5m ago   │ │
│ │ "Let's explore this..."  │ │
│ └──────────────────────────┘ │
│                              │
│ ┌──────────────────────────┐ │
│ │ 🔗 Alternative approach  │ │
│ │ └─ 7 messages • 12m ago  │ │
│ │ "What if we try..."      │ │
│ └──────────────────────────┘ │
│                              │
│ [+ New Sub-chat]             │ ← Future feature
└──────────────────────────────┘
```

**Specs:**
- **Width:** 350px
- **Position:** Fixed right, full height
- **Colors:**
  - Background: `#1E1E1E` (dark)
  - Border: `1px solid #333333`
- **Scrolling:**
  - Overflow-y: auto
  - Custom scrollbar (8px width)
- **Animations:**
  - Slide in/out: 300ms cubic-bezier(0.4, 0, 0.2, 1)
  - Card hover: 200ms ease
- **Z-index:** 10000 (above ChatGPT/Gemini content)

---

### 3. Thread Card (Minimized)

**Anatomy:**
```
┌────────────────────────────────┐
│ 🔗 [Title - max 40 chars...]   │ ← Icon + Title
│ └─ 5 messages • 2m ago         │ ← Metadata
│ "Last message preview text..." │ ← Preview
└────────────────────────────────┘
```

**Specs:**
- **Height:** 70px (fixed)
- **Margin:** 8px
- **Padding:** 12px
- **Border-radius:** 8px
- **Border-left:** 4px solid [thread color]
- **Colors:**
  - Background: `#2A2A2A`
  - Hover: `#333333`
  - Active: `#3B82F6` (20% opacity)
  - Text: `#FFFFFF`
  - Metadata: `#888888`
  - Preview: `#AAAAAA`
- **Typography:**
  - Title: 14px, weight 600
  - Metadata: 11px, weight 400
  - Preview: 12px, weight 400
- **Interactions:**
  - Hover: Background change + translate(-4px)
  - Click: Expand to split-view
  - Right-click: Context menu (rename, delete, export)

**Visual Connection:**
- Dotted line from card to origin point in parent
- Color matches thread border color
- Animated pulse on hover

---

### 4. Split-View Layout

**Layout:**
```
┌──────────────────────────────────────────────────┐
│  Parent Thread (55%)  │ Sub-chat (45%)           │
├───────────────────────┼──────────────────────────┤
│                       │ ┌──────────────────────┐ │
│  [Origin highlight]   │ │ Breadcrumb           │ │
│                       │ │ Actions              │ │
│  User: Question       │ └──────────────────────┘ │
│                       │                          │
│  AI: Response with    │ ┌──────────────────────┐ │
│  [highlighted text]   │ │ Messages             │ │
│  ← glowing            │ │                      │ │
│                       │ │ User: Follow-up      │ │
│  (Dimmed, scrollable) │ │                      │ │
│  (Not interactive)    │ │ AI: Response         │ │
│                       │ │                      │ │
│                       │ └──────────────────────┘ │
│                       │                          │
│                       │ ┌──────────────────────┐ │
│                       │ │ Input                │ │
│                       │ │ [Type here...]       │ │
│                       │ │ [Send]               │ │
│                       │ └──────────────────────┘ │
└───────────────────────┴──────────────────────────┘
```

**Specs:**
- **Parent Side:**
  - Width: 55%
  - Opacity: 0.6
  - Pointer-events: none
  - Overflow-y: auto
  - Background: dim overlay

- **Sub-chat Side:**
  - Width: 45%
  - Opacity: 1.0
  - Fully interactive
  - Background: `#1E1E1E`

- **Divider:**
  - Width: 2px
  - Color: `#333333`
  - Draggable (future: resize panels)

- **Transition:**
  - Duration: 250ms
  - Easing: cubic-bezier(0.4, 0, 0.2, 1)
  - Properties: transform, opacity

---

### 5. Breadcrumb Navigation

**Appearance:**
```
Grandparent › Parent › Current Thread
```

**Interactive:**
- Each level is clickable
- Hover underlines
- Current level is bold
- Max 3 levels visible (ellipsis for more)

**Specs:**
- **Font-size:** 14px
- **Color:** `#888888`
- **Hover:** `#FFFFFF`
- **Current:** `#FFFFFF`, weight 600
- **Separator:** ` › ` (U+203A)
- **Max-width:** 80% of header
- **Overflow:** Text-ellipsis with tooltip

---

### 6. Action Buttons

**Primary Buttons:**
```
┌──────────────┐ ┌──────────────┐
│ Minimize     │ │ Make Parent  │
└──────────────┘ └──────────────┘
```

**Specs:**
- **Height:** 36px
- **Padding:** 12px 20px
- **Border-radius:** 6px
- **Font:** 14px, weight 500

**Button Styles:**

| Button | Background | Text | Border | Hover BG |
|--------|-----------|------|--------|----------|
| Minimize | `#333` | `#FFF` | None | `#444` |
| Make Parent | `#3B82F6` | `#FFF` | None | `#2563EB` |
| Delete | `#EF4444` | `#FFF` | None | `#DC2626` |
| Export | `#10B981` | `#FFF` | None | `#059669` |

---

### 7. Visual Connections

**Line Rendering:**
```
┌─────────────────────────┐
│ Parent Thread           │
│                         │
│ [Highlighted text] ····┐│
│                        ││
│ AI: Response           ││
│                        ││
└────────────────────────┼┘
                         │
                         │ ← Dotted line
                         │    Color: thread color
                         │    Animated pulse
                         │
        ┌────────────────▼──────┐
        │ Sidebar               │
        │ ┌──────────────────┐  │
        │ │ 🔗 Sub-chat      │  │ ← Destination
        │ └──────────────────┘  │
        └───────────────────────┘
```

**Implementation:**
- SVG overlay (z-index: 9999)
- Cubic bezier curve
- Dashed stroke: `4px 8px`
- Stroke-width: 2px
- Animated stroke-dashoffset

**Hover Effect:**
- Both endpoints pulse
- Line brightens
- Tooltip shows connection

---

### 8. Origin Highlight

**Appearance in Parent Thread:**
```
┌──────────────────────────────┐
│ AI: Here's an explanation... │
│                              │
│ [Selected text appears here  │
│  with special highlighting]  │ ← Glowing border
│                              │
│ ...continuation of response  │
└──────────────────────────────┘
```

**Specs:**
- **Background:** `rgba(59, 130, 246, 0.15)`
- **Border-left:** `3px solid #3B82F6`
- **Padding-left:** `12px`
- **Animation:** Pulse (2s infinite)
- **Glow:** Box-shadow with spread

```css
@keyframes pulse-glow {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.7);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(59, 130, 246, 0);
  }
}
```

---

## Interaction Patterns

### 1. Text Selection & Button Appearance

**Sequence:**
1. User selects text (mouseup)
2. Wait 300ms (debounce)
3. Check if selection is in AI response
4. Calculate button position
5. Fade in button (150ms)
6. Position relative to selection

**Edge Cases:**
- Selection too short (<10 chars): No button
- Selection crosses multiple messages: Use first message
- Selection in user message: No button (only AI responses)
- Multiple selections: Use latest

---

### 2. Sidebar Toggle

**Scenarios:**

**A. First Sub-chat Created:**
- Sidebar slides in from right
- Shows onboarding tooltip (first time only)
- Auto-focuses new thread card

**B. User Clicks Collapse:**
- Sidebar slides out to right
- Only collapse button (←) remains visible
- Preference saved to storage

**C. User Clicks Expand (when collapsed):**
- Sidebar slides in
- Restores previous state
- No onboarding tooltip

---

### 3. Thread Card Click

**Single Click:**
1. Check if another thread is expanded
2. If yes: Minimize that thread first (animate out)
3. Expand clicked thread (animate in)
4. Update breadcrumb
5. Highlight origin in parent
6. Focus input in expanded thread

**Right Click (Context Menu):**
```
┌──────────────────────┐
│ Rename              │
│ Change Color        │
│ Export             │
│ ──────────────────  │
│ Delete             │
└──────────────────────┘
```

---

### 4. Drag to Reorder (Future)

**Behavior:**
- User drags thread card
- Other cards shift to make space
- Drop zone highlights
- On drop: Reorder and save

---

### 5. Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + Shift + N` | Create sub-chat from selection |
| `Ctrl/Cmd + Shift + ]` | Next sub-chat |
| `Ctrl/Cmd + Shift + [` | Previous sub-chat |
| `Ctrl/Cmd + Shift + ↑` | Return to parent |
| `Ctrl/Cmd + Shift + M` | Minimize current |
| `Ctrl/Cmd + Shift + P` | Promote to parent |
| `Esc` | Close sidebar / Minimize |

---

## Visual Design System

### Color Palette

**Primary Colors:**
```
Blue:   #3B82F6  (Primary actions, links)
Green:  #10B981  (Success, positive actions)
Red:    #EF4444  (Danger, delete)
Yellow: #F59E0B  (Warning, attention)
Purple: #8B5CF6  (Special features)
```

**Neutral Colors:**
```
Black:     #000000
Gray-900:  #111111
Gray-800:  #1E1E1E  (Main background)
Gray-700:  #2A2A2A  (Card background)
Gray-600:  #333333  (Borders, hover)
Gray-500:  #666666
Gray-400:  #888888  (Metadata text)
Gray-300:  #AAAAAA  (Preview text)
Gray-200:  #CCCCCC
White:     #FFFFFF  (Primary text)
```

**Thread Colors (User-assignable):**
```
Blue:    #3B82F6
Green:   #10B981
Orange:  #F59E0B
Red:     #EF4444
Purple:  #8B5CF6
Pink:    #EC4899
```

---

### Typography

**Font Stack:**
```css
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
             Roboto, Helvetica, Arial, sans-serif;
```

**Type Scale:**
```
Heading 1: 24px / 32px (line-height) / 700 (weight)
Heading 2: 20px / 28px / 600
Heading 3: 16px / 24px / 600
Body:      14px / 20px / 400
Small:     12px / 16px / 400
Tiny:      11px / 14px / 400
```

---

### Spacing System

**Based on 4px grid:**
```
xs:  4px
sm:  8px
md:  12px
lg:  16px
xl:  24px
2xl: 32px
3xl: 48px
```

---

### Elevation / Shadows

```css
/* Level 1: Cards */
box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);

/* Level 2: Floating buttons */
box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);

/* Level 3: Modals */
box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);

/* Level 4: Tooltips */
box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
```

---

### Animations

**Timing Functions:**
```css
--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
--ease-out: cubic-bezier(0, 0, 0.2, 1);
--ease-in: cubic-bezier(0.4, 0, 1, 1);
```

**Durations:**
```css
--duration-fast: 150ms;
--duration-normal: 250ms;
--duration-slow: 400ms;
```

**Standard Transitions:**
```css
transition: all var(--duration-normal) var(--ease-in-out);
```

---

## Wireframes

### 1. Main View with Sidebar

```
┌──────────────────────────────────────────────────────────────┐
│ ChatGPT / Gemini Header                                  [←] │ ← Collapse btn
├──────────────────────────────────────┬───────────────────────┤
│                                      │ Sub-chats             │
│  Main Conversation                   │ ┌───────────────────┐ │
│                                      │ │ 🔗 Deep dive...   │ │
│  User: Tell me about...              │ │ └─ 3 msgs • 5m    │ │
│                                      │ │ "Let's explore..."│ │
│  AI: Here's an explanation           │ └───────────────────┘ │
│      [This part is interesting]······│                       │
│      and it connects to...           │ ┌───────────────────┐ │
│                                      │ │ 🔗 Alternative... │ │
│  User: Tell me more                  │ │ └─ 7 msgs • 12m   │ │
│                                      │ │ "What if we..."   │ │
│  AI: Certainly! Let me...            │ └───────────────────┘ │
│                                      │                       │
│                                      │ ┌───────────────────┐ │
│  [Type message here...]      [Send]  │ │ 🔗 Code example   │ │
│                                      │ │ └─ 2 msgs • 15m   │ │
│                                      │ │ "Show me code..." │ │
│                                      │ └───────────────────┘ │
│                                      │                       │
└──────────────────────────────────────┴───────────────────────┘
   75% width                              25% width
```

### 2. Split-View Mode

```
┌──────────────────────────────────────────────────────────────┐
│ Parent Thread (Dimmed)     │ Sub-chat: Deep dive into...      │
├────────────────────────────┼──────────────────────────────────┤
│                            │ Breadcrumb: Parent › Deep dive   │
│ User: Tell me about...     │ [Minimize] [Make Parent]         │
│                            │                                  │
│ AI: Here's explanation     │ ┌──────────────────────────────┐ │
│     [This part interesting]│ │ User: Can you explain this?  │ │
│     ← Origin highlight     │ │                              │ │
│     and it connects to...  │ │ AI: Of course! This refers   │ │
│                            │ │     to the concept where...  │ │
│ (Dimmed, not interactive)  │ │                              │ │
│                            │ │ User: What about edge cases? │ │
│                            │ │                              │ │
│                            │ │ AI: Great question! Edge     │ │
│                            │ │     cases include...         │ │
│                            │ └──────────────────────────────┘ │
│                            │                                  │
│                            │ [Ask about: "This part..."]      │
│                            │ [Send]                           │
└────────────────────────────┴──────────────────────────────────┘
   55% width                    45% width
```

### 3. Promoted Sub-chat View

```
┌──────────────────────────────────────────────────────────────┐
│ Breadcrumb: Original Parent › Promoted Thread            [←] │
├──────────────────────────────────────┬───────────────────────┤
│                                      │ Sub-chats             │
│  Promoted Thread (Now Main)          │ ┌───────────────────┐ │
│                                      │ │ 📁 Original Parent│ │
│  [Full conversation from sub-chat]   │ │ └─ 8 msgs         │ │
│                                      │ │ "Back to parent..." │
│  User: Follow-up question            │ └───────────────────┘ │
│                                      │                       │
│  AI: Based on our focused            │ ┌───────────────────┐ │
│      discussion...                   │ │ 🔗 New sub-chat   │ │
│                                      │ │ └─ 2 msgs         │ │
│  [Can create new sub-chats here]     │ │ "Exploring..."    │ │
│                                      │ └───────────────────┘ │
│                                      │                       │
│  [Type message...]           [Send]  │                       │
│                                      │                       │
└──────────────────────────────────────┴───────────────────────┘
```

---

## Responsive Behavior

### Viewport Width Adjustments

**Wide Screen (>1400px):**
- Sidebar: 400px
- Split-view: 60% / 40%

**Normal Screen (1024-1400px):**
- Sidebar: 350px (default)
- Split-view: 55% / 45%

**Narrow Screen (<1024px):**
- Sidebar: 300px
- Split-view: Full-screen toggle instead of side-by-side
- Swipe gestures to switch

**Mobile (Future):**
- Stack vertically
- Full-screen sub-chats
- Bottom sheet navigation

---

## Accessibility

### WCAG 2.1 Compliance

**Level AA Requirements:**

1. **Color Contrast**
   - Text: 4.5:1 minimum
   - Large text: 3:1 minimum
   - Interactive elements: 3:1

2. **Keyboard Navigation**
   - All features accessible via keyboard
   - Visible focus indicators
   - Logical tab order
   - Shortcut keys configurable

3. **Screen Readers**
   - ARIA labels on all interactive elements
   - Descriptive alt text
   - Announce dynamic changes
   - Semantic HTML structure

4. **Focus Management**
   - Focus moves to expanded sub-chat
   - Focus returns to trigger on close
   - Focus trapped in modals
   - Skip links available

### Implementation

```html
<!-- Thread Card -->
<div
  role="button"
  tabindex="0"
  aria-label="Sub-chat: Deep dive into neural networks, 3 messages, last active 5 minutes ago"
  aria-pressed="false"
  onclick="expandThread()"
  onkeypress="handleKeyPress(event)"
>
  ...
</div>

<!-- Split View -->
<div role="region" aria-label="Sub-chat conversation">
  <nav aria-label="Breadcrumb">
    <ol>
      <li><a href="#" aria-current="false">Parent Thread</a></li>
      <li><a href="#" aria-current="page">Deep Dive</a></li>
    </ol>
  </nav>
</div>

<!-- Visual Connection (hidden from screen readers) -->
<svg aria-hidden="true">
  <path d="..." />
</svg>
```

### High Contrast Mode

Support Windows High Contrast Mode:
```css
@media (prefers-contrast: high) {
  .thread-card {
    border: 2px solid currentColor;
  }

  .origin-highlight {
    outline: 3px solid currentColor;
  }
}
```

### Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## Loading States

### 1. Creating Sub-chat

```
[Create Sub-chat] → [Creating...] → [✓ Created]
```

### 2. Expanding Thread

```
Thread card → Skeleton loader → Full content
```

### 3. AI Responding

```
[Thinking animation] → Streaming text → Complete
```

---

## Error States

### 1. Failed to Create Sub-chat

```
┌─────────────────────────────────┐
│ ⚠️ Failed to create sub-chat   │
│ [Retry] [Cancel]               │
└─────────────────────────────────┘
```

### 2. Storage Quota Exceeded

```
┌─────────────────────────────────────┐
│ ⚠️ Storage limit reached            │
│ Delete old threads to free space   │
│ [Manage Storage]                   │
└─────────────────────────────────────┘
```

### 3. Lost Connection

```
┌──────────────────────────────────┐
│ ⚠️ Connection lost               │
│ Retrying... (3s)                 │
│ [Retry Now] [Cancel]             │
└──────────────────────────────────┘
```

---

**Next Document:** [04_DATA_MODELS.md](./04_DATA_MODELS.md)
