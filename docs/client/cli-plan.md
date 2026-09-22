# CLI Terminal Application: Implementation Plan & Roadmap

This document is the plan for a Node.js CLI tool. **React Ink** renders the tool, and a shared, type-safe **EventEmitter** connects its parts. The plan covers the architecture, the module breakdown, the engineering phases and the code recipes.

> **How this plan fits the IRC client:** this plan is a generic blueprint (`my-cli-app`, `WorkerService`). For the IRC client, the "backend processing layer" is the GraphQL connection to the server. That connection sends queries and mutations over HTTP, and it receives `onMessageReceived` over `graphql-ws`. Its events feed the Ink UI. Generate the GraphQL types with graphql-codegen from the `schema.graphql` file of the server. As an alternative, introspect `http://127.0.0.1:3001/graphql`. The client is a separate project in `client/`. It shares no code with the server ([ADR 0004](../decisions/0004-independent-projects.md)).

---

## 1. Project Overview & Architectural Vision

The application has two parts: a headless engine (**Backend Processing Layer**) and a reactive terminal user interface (**UI Layout Layer**). A typed event bus connects the two parts.

### Directory Structure Blueprint

```text
my-cli-app/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.tsx              # Main entry point (boots layout & core processes)
│   ├── types/
│   │   └── events.ts          # Shared source-of-truth TypeScript event definitions
│   ├── backend/
│   │   ├── WorkerService.ts   # Main background engine extending EventEmitter
│   │   └── ProcessManager.ts  # Handles underlying system automation or tasks
│   └── frontend/
│       ├── App.tsx            # Main layout configuration for Ink UI
│       ├── hooks/
│       │   └── useEventStream.ts # Custom React hook tracking event lifecycles safely
│       └── components/
│           ├── Dashboard.tsx  # Central operational status display
│           └── LogViewer.tsx  # Real-time scrolling output component
```

---

## 2. Shared Source of Truth: `src/types/events.ts`

With this layout, the compiler makes sure that the event payloads match between the background processing threads and the user display.

```typescript
import { EventEmitter as NodeEventEmitter } from 'node:events';

export interface CliApplicationEvents {
  // Task lifecycle signals
  'task:start': [taskId: string, description: string];
  'task:progress': [taskId: string, percent: number];
  'task:complete': [taskId: string, result: string];
  'task:failed': [taskId: string, error: string];
  
  // Operational telemetry
  'log': [level: 'info' | 'warn' | 'error', message: string, timestamp: number];
  'system:status': [isConnected: boolean, cpuUsage: number];
}

// Extensible wrapper for strongly typed handlers
export type TypedEmitter = NodeEventEmitter<CliApplicationEvents>;
```

---

## 3. The Backend Processing Layer: `src/backend/WorkerService.ts`

The service is a native subclass of the built-in Node `EventEmitter`. Modern engines (Node.js 22+) support this directly.

```typescript
import { EventEmitter } from 'node:events';
import { CliApplicationEvents } from '../types/events';

export class WorkerService extends EventEmitter<CliApplicationEvents> {
  private activeTasks: Set<string> = new Set();

  constructor() {
    super();
  }

  public async executePipeline(taskId: string, description: string): Promise<void> {
    if (this.activeTasks.has(taskId)) {
      this.emit('log', 'warn', `Task ${taskId} is already running. Ignoring instruction.`, Date.now());
      return;
    }

    this.activeTasks.add(taskId);
    this.emit('task:start', taskId, description);
    this.emit('log', 'info', `Initialized pipeline context for: ${description}`, Date.now());

    try {
      // Simulating a real, chunked production job sequence
      for (let percent = 0; percent <= 100; percent += 20) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        
        // Push a simulated CPU health variance metric alongside progress
        const simulatedCpu = Math.floor(Math.random() * 30) + 20;
        this.emit('task:progress', taskId, percent);
        this.emit('system:status', true, simulatedCpu);
      }

      this.emit('task:complete', taskId, 'Operational telemetry recorded successfully.');
      this.emit('log', 'info', `Pipeline ${taskId} cleanly completed execution.`, Date.now());
    } catch (err: any) {
      const errMsg = err?.message || String(err);
      this.emit('task:failed', taskId, errMsg);
      this.emit('log', 'error', `Pipeline execution failure at ${taskId}: ${errMsg}`, Date.now());
    } finally {
      this.activeTasks.delete(taskId);
    }
  }
}
```

---

## 4. The Reactive UI Layer: `src/frontend/`

The React hooks remove their event handlers when a component unmounts. This prevents leaks of retained context in terminal shells.

### Custom React Hook: `src/frontend/hooks/useEventStream.ts`

```typescript
import { useEffect } from 'react';
import { WorkerService } from '../../backend/WorkerService';
import { CliApplicationEvents } from '../../types/events';

export function useEventStream<K extends keyof CliApplicationEvents>(
  worker: WorkerService,
  event: K,
  callback: (...args: CliApplicationEvents[K]) => void
) {
  useEffect(() => {
    worker.on(event, callback);
    return () => {
      worker.off(event, callback);
    };
  }, [worker, event, callback]);
}
```

### Layout Shell: `src/frontend/App.tsx`

```tsx
import React, { useState, useCallback } from 'react';
import { Box, Text, useInput } from 'ink';
import { WorkerService } from '../backend/WorkerService';
import { useEventStream } from './hooks/useEventStream';

interface AppProps {
  worker: WorkerService;
}

export const App: React.FC<AppProps> = ({ worker }) => {
  const [taskContext, setTaskContext] = useState<{ id: string; desc: string; progress: number }>({
    id: '',
    desc: 'Standing By',
    progress: 0
  });
  const [sysMetrics, setSysMetrics] = useState({ connected: true, cpu: 0 });
  const [logs, setLogs] = useState<string[]>([]);

  // Capture processing signals via custom hook
  useEventStream(worker, 'task:start', useCallback((id, desc) => {
    setTaskContext({ id, desc, progress: 0 });
  }, []));

  useEventStream(worker, 'task:progress', useCallback((_id, percent) => {
    setTaskContext((prev) => ({ ...prev, progress: percent }));
  }, []));

  useEventStream(worker, 'log', useCallback((level, message) => {
    const timestamp = new Date().toLocaleTimeString();
    const formatted = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
    setLogs((prev) => [...prev.slice(-5), formatted]); // Keep the last 5 logs
  }, []));

  useEventStream(worker, 'system:status', useCallback((connected, cpu) => {
    setSysMetrics({ connected, cpu });
  }, []));

  // Handle process-wide termination key sequences cleanly
  useInput((input, key) => {
    if (input === 'q' || key.ctrl && input === 'c') {
      process.exit(0);
    }
    if (input === 's') {
      // Instantly dispatch a simulated job sequence via background thread
      worker.executePipeline(`job-${Math.floor(Math.random() * 1000)}`, 'Database Compaction');
    }
  });

  const progressBarLength = 20;
  const progressBlocks = Math.round((taskContext.progress / 100) * progressBarLength);
  const barGraphic = '█'.repeat(progressBlocks) + '░'.repeat(progressBarLength - progressBlocks);

  return (
    <Box flexDirection="column" padding={1}>
      {/* Header Board */}
      <Box borderStyle="double" borderColor="cyan" paddingX={2} marginBottom={1}>
        <Text bold color="cyan">⚡ ENGINE STATUS CONSOLE </Text>
        <Box marginLeft={4}>
          <Text dimColor>CPU: </Text>
          <Text color={sysMetrics.cpu > 70 ? 'red' : 'green'}>{sysMetrics.cpu}%</Text>
        </Box>
      </Box>

      {/* Task Monitor panel */}
      <Box flexDirection="column" marginBottom={1}>
        <Text bold>Active Operation: <Text color="yellow">{taskContext.desc}</Text></Text>
        <Text color="green">
          Progress: [{barGraphic}] {taskContext.progress}%
        </Text>
      </Box>

      {/* Real-time scrolling output terminal */}
      <Box flexDirection="column" borderStyle="round" borderColor="gray" paddingX={1}>
        <Text bold dimColor>System Logs Stream:</Text>
        {logs.length === 0 ? (
          <Text italic color="gray">No active system events registered.</Text>
        ) : (
          logs.map((log, i) => <Text key={i} color="white">{log}</Text>)
        )}
      </Box>

      {/* Interactive Hotkey Helper */}
      <Box marginTop={1}>
        <Text dimColor>Hotkeys: </Text>
        <Text color="magenta">[S]</Text><Text dimColor> Trigger Task  </Text>
        <Text color="magenta">[Q]</Text><Text dimColor> Safe Exit</Text>
      </Box>
    </Box>
  );
};
```

---

## 5. Main Entry Configuration: `src/index.tsx`

```tsx
import React from 'react';
import { render } from 'ink';
import { WorkerService } from './backend/WorkerService';
import { App } from './frontend/App';

// Instantiate single backend business engine instance
const workerInstance = new WorkerService();

// Run and attach to the reactive component render pipeline
const { waitUntilExit } = render(<App worker={workerInstance} />);

// Fire an initial notification log cleanly on launch
workerInstance.emit('log', 'info', 'Interactive CLI runtime initialized cleanly.', Date.now());

// Ensure asynchronous rendering loops don't conflict with main processes
waitUntilExit().then(() => {
  console.log('CLI Session Terminated.');
});
```

---

## 6. Implementation Roadmap phases

### Phase 1: Environment Definition (Target Baseline: Day 1-2)

* Add `"ink"`, `"react"` and `"typescript"` to `package.json`.
* Set `"jsx": "react-jsx"` in `tsconfig.json`, so that TypeScript compiles the JSX components.
* Write the custom event types in `src/types/events.ts`.

### Phase 2: Engine Integration (Target Baseline: Day 3-4)

* Build the standalone `WorkerService.ts` classes.
* Write local test files that use `tsc --noEmit` to find type errors in the event parameters at compile time.

### Phase 3: Display Component Layout (Target Baseline: Day 5-6)

* Connect the custom hooks (`useEventStream`), so that they remove their handlers when a component unmounts.
* Build multi-panel dashboards with borders, active color thresholds and text graphics.
* Use `useInput` from React Ink to bind the keys that stop the app.

### Phase 4: Stress-Testing & Polish (Target Baseline: Day 7)

* Make sure that frequent events do not make the display slow.
* Write the build scripts for distribution. Use a bundler such as `tsup`, or use `tsc`.
