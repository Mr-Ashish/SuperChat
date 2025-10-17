# Product Requirements Document (PRD)
## Multi-Threaded Chat Extension for ChatGPT & Gemini

**Product Name:** ThreadFlow (working title)
**Version:** 1.0 MVP
**Document Date:** October 16, 2025
**Author:** Product Team

---

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Product Vision](#product-vision)
3. [Target Users](#target-users)
4. [Core Features](#core-features)
5. [User Stories](#user-stories)
6. [Feature Specifications](#feature-specifications)
7. [Success Metrics](#success-metrics)
8. [Out of Scope (Future)](#out-of-scope-future)

---

## Executive Summary

### Problem Statement
Current AI chat interfaces (ChatGPT, Gemini) force users into linear conversations, making it difficult to:
- Explore tangential ideas without losing main conversation context
- Deep-dive into specific topics while keeping the broader discussion accessible
- Organize complex thought processes with multiple branching discussions
- Return to previous context after exploring side topics

### Solution
ThreadFlow is a Chrome extension that enables **multi-threaded conversations** within ChatGPT and Gemini, allowing users to:
- Create sub-chats by highlighting any text in responses
- Maintain visual hierarchy of parent-child conversation relationships
- Switch between threads without losing context
- Export entire conversation trees for documentation

### Key Differentiators
- **Context-aware branching** - Sub-chats inherit conversation history without redundancy
- **Visual thread management** - Sidebar panel with minimized thread previews
- **Unified experience** - Works identically across ChatGPT and Gemini
- **Recursive threading** - Sub-chats can become parents to their own sub-chats
- **Smart auto-save** - Never lose your conversation threads

---

## Product Vision

### Vision Statement
*"Enable users to think in multiple dimensions within AI conversations, organizing complex ideas through intuitive thread management while maintaining complete context awareness."*

### Mission
Make AI conversations as flexible as human thought processes - allowing exploration, tangents, deep-dives, and organization without losing the thread of the main discussion.

### 3-Year Vision
1. **Year 1 (MVP):** Launch with ChatGPT & Gemini support, core threading features
2. **Year 2:** Add collaboration, templates, cross-platform sync, advanced export
3. **Year 3:** AI-powered thread insights, integration with knowledge management tools, team workspaces

---

## Target Users

### Primary Personas

#### 1. Research Analyst - "Sarah"
**Demographics:**
- Age: 28-45
- Occupation: Market/Data/Academic Researcher
- Tech Savvy: High

**Goals:**
- Explore multiple research directions simultaneously
- Organize findings into coherent structure
- Document research process for reports

**Pain Points:**
- Loses track of side questions during main research
- Difficult to revisit specific sub-topics
- Can't organize AI conversations into structured reports

**Use Case:**
Researching "AI impact on healthcare" - creates sub-chats for:
- Diagnostic AI (sub-sub-chat: FDA regulations)
- Treatment planning
- Patient data privacy (sub-sub-chat: HIPAA compliance)

---

#### 2. Software Developer - "Alex"
**Demographics:**
- Age: 25-40
- Occupation: Software Engineer/Architect
- Tech Savvy: Very High

**Goals:**
- Debug issues while maintaining main development flow
- Explore alternative implementation approaches
- Document decision-making process

**Pain Points:**
- Loses context when asking clarifying questions
- Difficult to compare different solution approaches
- Can't reference previous explorations

**Use Case:**
Building API endpoint - creates sub-chats for:
- Authentication approach (sub-sub-chat: JWT vs OAuth)
- Error handling strategy
- Performance optimization
- Database schema design

---

#### 3. Content Creator - "Maya"
**Demographics:**
- Age: 24-38
- Occupation: Writer/Blogger/Content Strategist
- Tech Savvy: Medium

**Goals:**
- Brainstorm content ideas without losing main outline
- Deep-dive into specific sections
- Organize research for articles/videos

**Pain Points:**
- Creative tangents disrupt main content flow
- Difficult to organize multiple article ideas
- Can't track which AI responses led to final decisions

**Use Case:**
Writing "Guide to Remote Work" - creates sub-chats for:
- Tool recommendations (sub-sub-chat: individual tool reviews)
- Work-life balance tips
- Communication strategies
- Home office setup

---

#### 4. Student/Learner - "David"
**Demographics:**
- Age: 18-30
- Occupation: Student/Self-learner
- Tech Savvy: Medium-High

**Goals:**
- Ask clarifying questions without disrupting main lesson
- Explore prerequisites for concepts
- Build knowledge tree on complex topics

**Pain Points:**
- Asking "what is X?" interrupts main explanation
- Can't track which concepts need more review
- Loses overview of what's been covered

**Use Case:**
Learning "Neural Networks" - creates sub-chats for:
- Linear algebra prerequisites
- Activation functions (sub-sub-chat: ReLU vs Sigmoid)
- Backpropagation deep-dive
- Real-world applications

---

### Secondary Personas
- **Consultant:** Exploring client solutions with multiple approaches
- **Product Manager:** Feature brainstorming with dependency tracking
- **Legal Professional:** Researching case law with nested precedents
- **Teacher/Educator:** Creating lesson plans with tangential explanations

---

## Core Features

### MVP Features (Must Have)

#### 1. Text Highlighting & Sub-chat Creation
**User Action:** Select/highlight text in AI response
**System Response:** Show "Create Sub-chat" option
**Result:** New sub-chat created in sidebar with selected text as starting context

**Acceptance Criteria:**
- ✅ Works on any text within AI responses
- ✅ Maintains conversation history up to highlight point
- ✅ Auto-generates sub-chat title from highlighted text
- ✅ Creates visual link from highlight to sub-chat
- ✅ Works in both ChatGPT and Gemini

---

#### 2. Sidebar Thread Panel
**Visual Design:** Right-side panel (300-400px wide, collapsible)
**Contents:** Minimized view of all sub-chats for current parent thread

**Minimized Sub-chat Card (60-80px height):**
```
┌─────────────────────────────────────┐
│ 🔗 [Title: First 30 chars...]      │
│ └─ 3 messages • 2m ago             │
│    "Last message preview..."        │
└─────────────────────────────────────┘
```

**Acceptance Criteria:**
- ✅ Shows all sub-chats in chronological order
- ✅ Displays: title, message count, last activity time, preview
- ✅ Visual indicator connects to origin point in parent
- ✅ Hover shows full title tooltip
- ✅ Click expands sub-chat to split-view

---

#### 3. Split-View Mode
**Trigger:** Click on minimized sub-chat card
**Layout:** Parent thread (50-60% width) | Expanded sub-chat (40-50% width)

**Parent Thread (Left):**
- Slightly dimmed/reduced opacity
- Scrollable but not interactive
- Origin highlight point glows/pulses
- "Focus" button to return to full parent view

**Expanded Sub-chat (Right):**
- Full chat interface (input, messages, controls)
- Breadcrumb: "Parent > Sub-chat Title"
- "Minimize" button returns to sidebar
- "Make Parent" button promotes to main thread

**Acceptance Criteria:**
- ✅ Smooth transition animation (<300ms)
- ✅ Only one sub-chat expanded at a time
- ✅ Expanding different sub-chat auto-minimizes previous
- ✅ Can continue conversation in expanded sub-chat
- ✅ Parent thread shows visual connection to expanded sub-chat

---

#### 4. Promote Sub-chat to Parent
**Trigger:** Click "Make Parent" button in expanded sub-chat
**Effect:** Current sub-chat becomes new parent thread, previous parent accessible via breadcrumb

**New View:**
- Promoted sub-chat now full-screen
- Original parent appears in sidebar as minimized thread
- Breadcrumb shows: "Original Parent > Current Parent"
- Can create new sub-chats from promoted parent

**Acceptance Criteria:**
- ✅ All history preserved
- ✅ Visual hierarchy updated
- ✅ Can navigate back to original parent
- ✅ Promoted thread can have its own sub-chats
- ✅ Unlimited promotion depth (sub-sub-sub-chats possible)

---

#### 5. Context-Aware Sub-chat Initialization
**Context Included:**
- Full conversation history up to highlight point
- Selected text explicitly marked as focus
- System message indicating this is a focused sub-discussion

**Context Excluded:**
- Redundant re-statement of previous messages
- Messages after the highlight point
- Other sub-chat discussions

**Example Initialization:**
```
System: This is a focused sub-discussion branched from the main conversation about [topic].

Context: [Relevant conversation history]

User highlighted: "[Selected text]"

User wants to explore: [Auto-generated or user-provided focus]
```

**Acceptance Criteria:**
- ✅ AI understands it's a sub-discussion
- ✅ No redundant re-explanations of already covered topics
- ✅ Can reference parent context naturally
- ✅ Clear focus on highlighted topic

---

#### 6. Auto-save & Persistence
**Behavior:**
- Auto-save after every message (debounced 2s)
- Save entire thread structure (parent + all sub-chats)
- Persist across browser sessions
- Sync to chrome.storage.local

**Data Stored:**
```javascript
{
  parentThread: {
    id: "thread-uuid",
    messages: [...],
    subChats: ["subchat-uuid-1", "subchat-uuid-2"],
    metadata: { ... }
  },
  subChats: {
    "subchat-uuid-1": {
      id: "subchat-uuid-1",
      parentId: "thread-uuid",
      originMessageId: "msg-uuid",
      originText: "highlighted text",
      messages: [...],
      subChats: ["subchat-uuid-3"],
      isPromoted: false
    }
  }
}
```

**Acceptance Criteria:**
- ✅ No data loss on browser crash
- ✅ Threads available after closing/reopening browser
- ✅ Preserves hierarchy structure
- ✅ Maintains visual connection metadata

---

#### 7. Visual Thread Connections
**Visual Indicators:**
- Dotted line from highlight to sub-chat card
- Color-coded threads (primary, secondary, tertiary)
- Depth indicator (Thread > Sub > Sub-sub)
- Origin point highlight in parent thread

**Hover Effects:**
- Hovering sub-chat highlights origin point
- Hovering origin point highlights related sub-chat
- Animated pulse effect on connections

**Acceptance Criteria:**
- ✅ Clear visual hierarchy
- ✅ Easy to trace thread origins
- ✅ Works with multiple sub-chats
- ✅ Doesn't clutter main UI

---

#### 8. Export Thread Structure
**Format:** Markdown with visual hierarchy

**Example Output:**
```markdown
# Main Thread: [Title]
Started: Oct 16, 2025 10:30 AM

## Message 1: User
[User message]

## Message 2: AI
[AI response]

### 🔗 Sub-chat 1: [Sub-chat Title]
Branched from: "[Highlighted text]"

#### Message 1: User
[Sub-chat message]

#### Message 2: AI
[Sub-chat response]

##### 🔗 Sub-sub-chat 1.1: [Title]
Branched from: "[Highlighted text]"

[Sub-sub messages...]

---

## Message 3: User (Main Thread continued)
[Continuing main thread...]
```

**Export Options:**
- Markdown (default)
- JSON (for programmatic use)
- HTML (with styling)
- PDF (formatted, future)

**Acceptance Criteria:**
- ✅ Clear hierarchy with indentation
- ✅ Shows branching points
- ✅ Includes timestamps
- ✅ Preserves all context
- ✅ Easy to navigate exported file

---

#### 9. Dual Provider Support (ChatGPT & Gemini)
**Identical Functionality:**
- Same UI/UX on both platforms
- Same threading behavior
- Same storage format
- Cross-compatible exports

**Provider-Specific:**
- Different fetch interception endpoints
- Different authentication mechanisms
- Different message formats (normalized internally)

**Acceptance Criteria:**
- ✅ Feature parity on both platforms
- ✅ Consistent user experience
- ✅ Can switch between providers seamlessly
- ✅ Export works for both

---

#### 10. Thread Management
**Features:**
- Rename sub-chats (double-click title)
- Delete sub-chats (with confirmation)
- Reorder sub-chats (drag-and-drop in sidebar)
- Collapse/expand sidebar
- Search within thread (Ctrl+F behavior)

**Acceptance Criteria:**
- ✅ Changes persist immediately
- ✅ Can't delete parent while sub-chats exist
- ✅ Clear warning dialogs for destructive actions
- ✅ Undo capability for deletions (30s window)

---

### Nice-to-Have (MVP+)

#### 11. Quick Navigation
- Keyboard shortcuts (Ctrl+Shift+S for sub-chat)
- Thread switcher (Ctrl+T shows all threads)
- Breadcrumb navigation bar
- "Back" button to return to previous view

---

#### 12. Thread Templates
**Pre-defined structures:**
- "Deep Dive" - Focused exploration
- "Compare Options" - Side-by-side analysis
- "Debug" - Problem-solving structure
- "Research" - Topic investigation

---

#### 13. Color Coding
**User-customizable:**
- Assign colors to sub-chats
- Visual categories (brainstorm, research, code, etc.)
- Color legend in sidebar

---

## User Stories

### Epic 1: Sub-chat Creation

**US-1.1: As a user, I want to highlight text in an AI response and create a focused sub-chat**
- **Given** I'm viewing an AI response in ChatGPT
- **When** I highlight a portion of text
- **Then** I see a "Create Sub-chat" button appear
- **And** clicking it creates a new sub-chat in the sidebar
- **And** the sub-chat inherits conversation context up to that point

**US-1.2: As a user, I want the sub-chat to focus on my highlighted text without repeating previous context**
- **Given** I created a sub-chat from highlighted text
- **When** I send my first message in the sub-chat
- **Then** the AI understands this is a focused discussion
- **And** it doesn't repeat information already covered in parent thread
- **And** it can reference parent context when relevant

---

### Epic 2: Thread Navigation

**US-2.1: As a user, I want to see all my sub-chats in a sidebar**
- **Given** I have created multiple sub-chats
- **When** I view the parent thread
- **Then** I see all sub-chats listed in the right sidebar
- **And** each shows a preview and last activity time
- **And** I can see which originated from which part of parent

**US-2.2: As a user, I want to expand a sub-chat to split-view mode**
- **Given** I click on a minimized sub-chat
- **When** the sub-chat expands
- **Then** I see the parent thread on the left (dimmed)
- **And** the sub-chat fully functional on the right
- **And** I can continue the sub-chat conversation
- **And** I can see the connection to the parent

**US-2.3: As a user, I want to minimize a sub-chat back to the sidebar**
- **Given** I have a sub-chat expanded in split-view
- **When** I click "Minimize"
- **Then** the sub-chat returns to sidebar as a card
- **And** the parent thread returns to full-screen
- **And** my sub-chat work is auto-saved

---

### Epic 3: Thread Hierarchy

**US-3.1: As a user, I want to promote a sub-chat to become the main parent**
- **Given** I have a sub-chat that became more important
- **When** I click "Make Parent" in the expanded sub-chat
- **Then** that sub-chat becomes the new main thread
- **And** the previous parent appears as a thread in sidebar
- **And** I can navigate back to original parent via breadcrumb

**US-3.2: As a user, I want to create sub-chats from sub-chats (nested threading)**
- **Given** I promoted a sub-chat to parent
- **When** I highlight text in this new parent
- **Then** I can create sub-chats from it
- **And** the hierarchy is preserved (grandparent > parent > child)
- **And** I can navigate the full hierarchy

---

### Epic 4: Data Persistence

**US-4.1: As a user, I want my threads to auto-save so I never lose work**
- **Given** I'm working in a thread
- **When** I send a message or create a sub-chat
- **Then** changes save automatically within 2 seconds
- **And** I see a visual confirmation
- **And** my work persists across browser restarts

**US-4.2: As a user, I want to export my entire conversation structure**
- **Given** I have a complex thread with multiple sub-chats
- **When** I click "Export"
- **Then** I receive a formatted Markdown file
- **And** it shows the full hierarchy with clear indentation
- **And** it includes all branching points
- **And** I can easily understand the conversation flow

---

### Epic 5: Cross-Platform Consistency

**US-5.1: As a user, I want the same experience on ChatGPT and Gemini**
- **Given** I use both ChatGPT and Gemini
- **When** I use the extension on either platform
- **Then** I get identical threading features
- **And** the UI looks and behaves the same way
- **And** my workflow is consistent

---

## Feature Specifications

### Thread Structure Data Model

```typescript
interface Thread {
  id: string;                    // UUID v4
  title: string;                 // Auto-generated or user-edited
  messages: Message[];           // Conversation messages
  subThreads: string[];          // Array of child thread IDs
  parentThreadId: string | null; // null if root thread
  originMessageId: string | null;// Parent message this branched from
  originText: string | null;     // Highlighted text that created this
  createdAt: timestamp;
  updatedAt: timestamp;
  isPromoted: boolean;           // Was this promoted from sub-chat?
  metadata: {
    provider: 'chatgpt' | 'gemini';
    model: string;               // gpt-4, gemini-pro, etc.
    color: string | null;        // User-assigned color
    position: number;            // Order in sidebar
  };
}

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: timestamp;
  metadata: {
    modelSlug: string;
    tokens: number | null;
  };
}
```

---

### UI Component Specifications

#### Sidebar Panel
```css
.thread-sidebar {
  position: fixed;
  right: 0;
  top: 0;
  width: 350px;
  height: 100vh;
  background: #1e1e1e;
  border-left: 1px solid #333;
  z-index: 1000;
  transition: transform 0.3s ease;
}

.thread-sidebar.collapsed {
  transform: translateX(350px);
}

.thread-card-minimized {
  height: 70px;
  margin: 8px;
  padding: 12px;
  background: #2a2a2a;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}

.thread-card-minimized:hover {
  background: #333;
}
```

#### Split-View Layout
```css
.split-view-container {
  display: flex;
  height: 100vh;
  gap: 2px;
}

.parent-thread-dimmed {
  flex: 0 0 55%;
  opacity: 0.6;
  pointer-events: none;
  overflow-y: auto;
}

.subchat-expanded {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #1e1e1e;
}
```

---

### Interaction Flows

#### Flow 1: Creating First Sub-chat
```
1. User highlights text in AI response
2. "Create Sub-chat" button appears near selection
3. User clicks button
4. Sidebar slides in (if not already visible)
5. New thread card appears in sidebar
6. Title auto-generated from first 5-7 words
7. Visual line connects highlight to new card
8. Auto-save triggered
9. User can click card to expand
```

#### Flow 2: Expanding Sub-chat
```
1. User clicks minimized thread card
2. Parent thread slides to left (55% width)
3. Parent thread dims to 60% opacity
4. Sub-chat expands on right (45% width)
5. Breadcrumb appears: "Parent > Sub-chat"
6. Origin point in parent glows
7. User can now interact with sub-chat
8. Input focus automatically set to sub-chat
```

#### Flow 3: Promoting Sub-chat
```
1. User clicks "Make Parent" in expanded sub-chat
2. Confirmation dialog: "Promote to main thread?"
3. User confirms
4. Current view becomes full-screen
5. Previous parent moves to sidebar as minimized card
6. Breadcrumb updates to show hierarchy
7. New sub-chats can be created from promoted thread
8. Auto-save updates hierarchy
```

---

## Success Metrics

### Adoption Metrics (First 3 Months)
- **Installations:** 10,000 active users
- **Activation:** 60% create at least one sub-chat
- **Retention:** 40% weekly active users

### Engagement Metrics
- **Sub-chats per conversation:** Avg 2-3
- **Thread depth:** 80% use 2+ levels, 20% use 3+ levels
- **Session duration:** +30% increase vs. non-threaded conversations
- **Export usage:** 20% of users export at least once

### Quality Metrics
- **Crash rate:** <0.1%
- **Load time:** <300ms for thread creation
- **Save success:** >99.9%
- **User satisfaction:** 4.2+ / 5 stars

### Business Metrics
- **Conversion to Pro:** 8-12% of active users
- **Churn rate:** <10% monthly
- **Feature adoption:** 70% use threading regularly

---

## Out of Scope (Future Versions)

### V2.0 Features
- **Cross-device sync** via cloud storage
- **Collaboration** - Share threads with others
- **AI Insights** - Auto-detect related sub-chats
- **Templates** - Pre-built thread structures
- **Advanced export** - PDF, Mind map visualization

### V3.0 Features
- **Team workspaces** - Shared thread libraries
- **API integration** - Export to Notion, Obsidian, etc.
- **Voice input** - Create sub-chats via voice
- **Mobile support** - React Native app
- **Analytics** - Thread usage insights

### Future Explorations
- **Multi-provider threading** - Sub-chat in Gemini, parent in ChatGPT
- **Merge threads** - Combine related discussions
- **Thread search** - Full-text search across all threads
- **Version control** - Track changes over time
- **Public thread library** - Share useful thread structures

---

## Open Questions & Decisions Needed

### Technical Decisions
1. **Storage limit:** What's max thread depth? (Recommend: 5 levels)
2. **Message limit:** Max messages per thread? (Recommend: 500)
3. **Sync strategy:** Local-only or optional cloud? (Recommend: Local MVP, cloud V2)

### UX Decisions
1. **Default sidebar:** Open or closed? (Recommend: Closed, opens when sub-chat created)
2. **Thread colors:** Auto-assigned or user choice? (Recommend: Auto with user override)
3. **Minimize behavior:** Auto-minimize previous or manual? (Recommend: Auto)

### Business Decisions
1. **Pricing model:** Freemium vs. paid-only? (Recommend: Freemium)
2. **Free tier limits:** 3 sub-chats per parent or unlimited? (Recommend: 3 for free)
3. **Launch platforms:** Chrome only or multi-browser? (Recommend: Chrome first)

---

## Appendix

### Competitive Analysis

| Feature | ThreadFlow | ChatGPT Folders | Notion AI | Comparison |
|---------|-----------|-----------------|-----------|------------|
| Sub-threading | ✅ Recursive | ❌ Flat | ❌ None | **Winner** |
| Visual hierarchy | ✅ Sidebar+links | ❌ List only | ❌ N/A | **Winner** |
| Context preservation | ✅ Smart | ⚠️ Manual | ❌ Separate | **Winner** |
| Export structure | ✅ Hierarchical | ⚠️ Separate files | ✅ Good | Tie |
| Cross-platform | ✅ ChatGPT+Gemini | ✅ ChatGPT only | ✅ Own platform | **Winner** |

### Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| ChatGPT UI changes | High | High | Robust selectors, fallback detection |
| Storage quota | Medium | Medium | Cleanup old threads, warn users |
| Performance issues | Low | High | Lazy loading, virtualization |
| User confusion | Medium | Medium | Onboarding tutorial, help tooltips |
| Gemini API changes | Medium | High | Version detection, graceful degradation |

---

**Next Steps:**
1. Review and approve PRD
2. Create technical architecture document
3. Design UI mockups and prototypes
4. Begin development sprints

**Questions/Feedback:** [Contact product team]
