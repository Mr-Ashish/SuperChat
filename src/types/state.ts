/**
 * Redux state type definitions for ThreadFlow extension
 */

import { Thread, ThreadNode, UUID, ExportFormat, PlatformType } from './thread';
import { AIProvider } from './provider';

/**
 * Threads state slice
 */
export interface ThreadsState {
  /** All threads indexed by ID */
  byId: Record<UUID, Thread>;

  /** Array of all thread IDs */
  allIds: UUID[];

  /** Root thread IDs (threads without parents) */
  rootIds: UUID[];

  /** Currently active thread ID */
  activeThreadId: UUID | null;

  /** Thread hierarchy index for fast lookups */
  hierarchyIndex: ThreadHierarchyIndex;

  /** Loading states */
  loading: {
    /** Loading all threads from storage */
    isLoadingThreads: boolean;

    /** Creating new thread */
    isCreatingThread: boolean;

    /** Sending message */
    isSendingMessage: boolean;

    /** Exporting threads */
    isExporting: boolean;
  };

  /** Error states */
  error: {
    /** General error message */
    message: string | null;

    /** Error type */
    type: ThreadsErrorType | null;
  };

  /** Last sync timestamp */
  lastSyncedAt: number | null;
}

/**
 * Thread hierarchy index for O(1) lookups
 */
export interface ThreadHierarchyIndex {
  /** Parent ID -> Child IDs mapping */
  parentToChildren: Record<UUID, UUID[]>;

  /** Child ID -> Parent ID mapping */
  childToParent: Record<UUID, UUID>;

  /** Thread depth cache */
  depthCache: Record<UUID, number>;
}

/**
 * Threads error types
 */
export enum ThreadsErrorType {
  LOAD_FAILED = 'load_failed',
  SAVE_FAILED = 'save_failed',
  CREATE_FAILED = 'create_failed',
  DELETE_FAILED = 'delete_failed',
  EXPORT_FAILED = 'export_failed',
  QUOTA_EXCEEDED = 'quota_exceeded',
}

/**
 * UI state slice
 */
export interface UIState {
  /** Sidebar state */
  sidebar: {
    /** Whether sidebar is open */
    isOpen: boolean;

    /** Sidebar width in pixels */
    width: number;

    /** Whether sidebar is pinned */
    isPinned: boolean;

    /** Active tab in sidebar */
    activeTab: SidebarTab;
  };

  /** Split-view state */
  splitView: {
    /** Whether split-view is active */
    isActive: boolean;

    /** Parent thread ID in split-view */
    parentThreadId: UUID | null;

    /** Child thread ID in split-view */
    childThreadId: UUID | null;

    /** Split ratio (0-1, left side percentage) */
    splitRatio: number;
  };

  /** Highlight state */
  highlight: {
    /** Currently highlighted text */
    selectedText: string | null;

    /** Selection range info */
    selectionRange: {
      startOffset: number;
      endOffset: number;
      messageId: string | null;
    } | null;

    /** Whether "Create Sub-chat" button is visible */
    isButtonVisible: boolean;

    /** Button position */
    buttonPosition: { x: number; y: number } | null;
  };

  /** Modal states */
  modals: {
    /** Export modal */
    export: {
      isOpen: boolean;
      selectedThreadIds: UUID[];
      format: ExportFormat;
    };

    /** Settings modal */
    settings: {
      isOpen: boolean;
    };

    /** Thread details modal */
    threadDetails: {
      isOpen: boolean;
      threadId: UUID | null;
    };
  };

  /** Toast notifications */
  toasts: ToastNotification[];

  /** Animation preferences */
  animations: {
    /** Enable animations */
    enabled: boolean;

    /** Reduce motion (accessibility) */
    reduceMotion: boolean;
  };
}

/**
 * Sidebar tab options
 */
export enum SidebarTab {
  THREADS = 'threads',
  HIERARCHY = 'hierarchy',
  SEARCH = 'search',
  SETTINGS = 'settings',
}

/**
 * Toast notification
 */
export interface ToastNotification {
  /** Unique notification ID */
  id: UUID;

  /** Notification message */
  message: string;

  /** Notification type */
  type: ToastType;

  /** Auto-dismiss duration (ms, null = manual dismiss) */
  duration: number | null;

  /** Timestamp when created */
  createdAt: number;
}

/**
 * Toast notification types
 */
export enum ToastType {
  SUCCESS = 'success',
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info',
}

/**
 * Settings state slice
 */
export interface SettingsState {
  /** Theme settings */
  theme: {
    /** Theme mode */
    mode: ThemeMode;

    /** Custom color accent */
    accentColor: string;

    /** Font size multiplier */
    fontScale: number;
  };

  /** Auto-save settings */
  autoSave: {
    /** Enable auto-save */
    enabled: boolean;

    /** Debounce delay in ms */
    debounceMs: number;
  };

  /** Storage settings */
  storage: {
    /** Current quota usage in bytes */
    usedBytes: number;

    /** Total quota in bytes */
    totalBytes: number;

    /** Warn threshold (0-1) */
    warnThreshold: number;
  };

  /** Provider settings */
  provider: {
    /** Current platform */
    platform: PlatformType | null;

    /** Enable context summarization */
    summarizeContext: boolean;

    /** Max context tokens */
    maxContextTokens: number;
  };

  /** UI preferences */
  ui: {
    /** Default sidebar width */
    defaultSidebarWidth: number;

    /** Default split ratio */
    defaultSplitRatio: number;

    /** Show thread depth warnings */
    showDepthWarnings: boolean;

    /** Depth warning threshold */
    depthWarningThreshold: number;
  };

  /** Keyboard shortcuts */
  shortcuts: {
    /** Enable keyboard shortcuts */
    enabled: boolean;

    /** Custom keybindings */
    keybindings: Record<ShortcutAction, string>;
  };

  /** Accessibility settings */
  accessibility: {
    /** High contrast mode */
    highContrast: boolean;

    /** Screen reader announcements */
    screenReaderAnnouncements: boolean;

    /** Keyboard-only navigation */
    keyboardNavigation: boolean;
  };

  /** First-time setup */
  onboarding: {
    /** Whether user has completed onboarding */
    completed: boolean;

    /** Current step (if in progress) */
    currentStep: number;
  };
}

/**
 * Theme mode options
 */
export enum ThemeMode {
  LIGHT = 'light',
  DARK = 'dark',
  AUTO = 'auto',
}

/**
 * Keyboard shortcut actions
 */
export enum ShortcutAction {
  TOGGLE_SIDEBAR = 'toggle_sidebar',
  CREATE_SUBCHAT = 'create_subchat',
  OPEN_SPLIT_VIEW = 'open_split_view',
  CLOSE_SPLIT_VIEW = 'close_split_view',
  EXPORT_THREAD = 'export_thread',
  SEARCH = 'search',
  SETTINGS = 'settings',
}

/**
 * Root Redux state
 */
export interface RootState {
  /** Threads data and hierarchy */
  threads: ThreadsState;

  /** UI state (sidebar, modals, etc.) */
  ui: UIState;

  /** User settings and preferences */
  settings: SettingsState;
}

/**
 * Thunk API configuration
 */
export interface ThunkAPI {
  state: RootState;
  extra: {
    /** Current AI provider instance */
    provider: AIProvider | null;
  };
}
