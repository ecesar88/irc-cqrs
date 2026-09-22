# Compact roadmap

## 🚀 IDP Progress Roadmap: Frameworkless CQRS IRC Clone (Backend MVP)

Hi [Manager Name],
To help track my progress on my IDP project, I have broken down the backend development into four independent, monthly milestones. Each milestone delivers a core part of the system architecture that I will demonstrate live during our 1-on-1 meetings.

## 🗓️ Month 1: The Write Path (Command Pipeline)

* What it is for: Establishing the core infrastructure that handles user requests, validates business rules, and safely updates the database.
* What I will be doing: Setting up the custom TypeScript Command Bus, configuring the relational database schemas (PostgreSQL) for users/channels, and building the code-first GraphQL Mutations (connectUser, sendMessage) using Pothos.
* 1-on-1 Live Demo: I will trigger an API mutation to send a message and show you the clean, structured data row instantly saved inside the PostgreSQL database.
* Project Progress: 🟢 25%

## 🗓️ Month 2: The Sync Engine (Asynchronous Projector)

* What it is for: Connecting our data-writing side to our fast data-reading side using a background worker event stream, keeping them completely decoupled.
* What I will be doing: Integrating the open-source Valkey in-memory client. I will write handlers that emit events (like MessageSentEvent) on database success, and build a background worker script to catch those events and construct real-time data cache lines inside Valkey.
* 1-on-1 Live Demo: I will execute a mutation and show you a terminal window running Valkey's monitor logs—demonstrating the backend worker catching and processing the event completely out-of-process in milliseconds.
* Project Progress: ⚪ 50%

## 🗓️ Month 3: The Read Path (Query Pipeline)

* What it is for: Exposing the high-speed caching memory layer to the user API, ensuring data fetching is blazing fast and never touches our primary database.
* What I will be doing: Writing a standalone TypeScript Query Bus, implementing dedicated lookup handlers, and defining GraphQL Queries (getChatHistory) that retrieve data exclusively via Valkey's fast list and set memory functions.
* 1-on-1 Live Demo: I will run a chat history query to show you its sub-millisecond retrieval speed. To prove the resilience of the architecture, I will shut down my PostgreSQL database entirely and show you that the query still returns instantly.
* Project Progress: ⚪ 75%

## 🗓️ Month 4: Live Event Streaming (GraphQL Subscriptions)

* What it is for: Completing the real-time core loop so users instantly receive message updates pushed directly to their screens via permanent network sockets.
* What I will be doing: Wiring the native graphql-ws library directly into the bare-metal server, building GraphQL Subscriptions (onMessageReceived), and setting up cleanup routines to remove users from active channel lists if their connection drops.
* 1-on-1 Live Demo: I will open two side-by-side GraphQL windows. When I send a message in Window A, you will see it pop up in Window B instantly over a live WebSocket stream without hitting refresh.
* Project Progress: ⚪ 100% (Backend MVP Complete)
