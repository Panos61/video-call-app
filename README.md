# Synapse — Real-Time Video Calling Platform

A full-stack, real-time video calling application built with **Go**, **React**, and **LiveKit** — featuring host controls, screen sharing, live chat, reactions, and a fully containerized deployment with automatic HTTPS. This is a not completed project.

**Live at** [app.panos-dev.com](https://app.panos-dev.com/)

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)
- [API Reference](#api-reference)
- [License](#license)

---

## Overview

Synapse is a WebRTC-powered video conferencing app designed to explore real-time communication at scale. It combines a Go backend for low-latency signaling and state management with a React frontend built on LiveKit's client SDK. All real-time features — chat, reactions, participant updates, settings sync — are powered through WebSockets and Redis Pub/Sub, while RabbitMQ handles chat message brokering for reliable delivery.

The entire stack is containerized with Docker and deployed behind Traefik as a reverse proxy with automatic Let's Encrypt TLS certificates.

---

## Features

### Video & Audio

- **HD video calls** powered by LiveKit's SFU infrastructure
- **Adaptive streaming** that adjusts quality based on network conditions
- **Audio processing** — automatic gain control, echo cancellation, noise suppression
- **Active speaker detection** with visual highlighting

### Host Controls

- **Assign host** — transfer host privileges to any participant
- **End call for all** — host can terminate the session for every participant on leave
- **Room kill** — host-only action to immediately close and clean up the room
- **Strict mode** — locks room settings so only the host can modify them

### Screen Sharing

- Native browser screen/window/tab sharing
- Dedicated screen share tile with focus and side-panel view modes

### Live Chat

- Real-time messaging via RabbitMQ + WebSocket
- Message auto-expiry (60s)
- Poll command support (`/poll`)
- Configurable permissions (host can restrict who sends messages)

### Reactions & Gestures

- 7 emoji reactions with floating animations
- Raise hand indicator visible to all participants

### Invitation System

- Shareable invite codes with configurable expiry (30s / 90s / 180s)
- Real-time invitation updates via Server-Sent Events (SSE)
- Permission toggle — host can allow or restrict members from inviting others

### Room Settings

- **Media devices** — switch audio/video input devices on the fly
- **Invitation** — configure code expiry and invite permissions
- **Chat** — toggle message permissions for participants
- **Permissions** — control screen sharing and messaging access
- **NFT login** — NFT-gated room access _(in progress)_
- **Strict mode** — globally locks all settings to host-only editing

### Participant Management

- Real-time participant list with media state indicators
- Host badge and role visualization
- Lobby with pre-call preview, device selection, and username/avatar setup

---

## Tech Stack

### Frontend

| Technology                | Purpose                             |
| ------------------------- | ----------------------------------- |
| **React 18** + TypeScript | UI framework                        |
| **Vite 6**                | Build tool & dev server             |
| **LiveKit Client SDK**    | WebRTC video/audio                  |
| **Tailwind CSS 4**        | Utility-first styling               |
| **shadcn/ui** + Radix UI  | Component library                   |
| **Framer Motion**         | Animations (reactions, transitions) |
| **TanStack Query**        | Server state & caching              |
| **React Router 7**        | Client-side routing                 |
| **React Hook Form** + Zod | Form handling & validation          |
| **Axios**                 | HTTP client with interceptors       |

### Backend

| Technology             | Purpose                                          |
| ---------------------- | ------------------------------------------------ |
| **Go 1.25**            | API server                                       |
| **Gorilla WebSocket**  | Real-time bidirectional communication            |
| **Redis 8**            | Primary data store, Pub/Sub for real-time events |
| **RabbitMQ 4**         | Message broker for chat                          |
| **LiveKit Server SDK** | Token generation & room management               |
| **JWT**                | Stateless authentication (HttpOnly cookies)      |

### Infrastructure

| Technology                    | Purpose                                          |
| ----------------------------- | ------------------------------------------------ |
| **Docker**                    | Containerization (multi-stage builds)            |
| **Docker Compose**            | Service orchestration                            |
| **Traefik v3**                | Reverse proxy, automatic HTTPS via Let's Encrypt |
| **Caddy 2**                   | Static file serving for the frontend             |
| **GitHub Container Registry** | Image hosting (`ghcr.io`)                        |

---

## Architecture

```
                    ┌──────────────────────────────────────┐
                    │       Traefik (Reverse Proxy)        │
                    │      :80 → :443 (HTTPS redirect)     │
                    │      Let's Encrypt auto-TLS          │
                    └──────────┬───────────────┬───────────┘
                               │               │
                 app.panos-dev.com      api.panos-dev.com
                               │               │
                    ┌──────────▼───┐    ┌──────▼──────────┐
                    │   Client     │    │     Server       │
                    │  (Caddy)     │    │     (Go)         │
                    │  React SPA   │    │   REST + WS      │
                    │   :80        │    │    :8080          │
                    └──────────────┘    └──┬─────────┬─────┘
                                           │         │
                                    ┌──────▼───┐ ┌───▼────────┐
                                    │  Redis   │ │  RabbitMQ  │
                                    │  :6379   │ │   :5672    │
                                    │ Store +  │ │   Chat     │
                                    │ Pub/Sub  │ │  Broker    │
                                    └──────────┘ └────────────┘
```

### Real-Time Communication Channels

| Channel       | Transport                 | Purpose                             |
| ------------- | ------------------------- | ----------------------------------- |
| Video/Audio   | LiveKit (WebRTC)          | Media streaming via SFU             |
| Chat          | RabbitMQ → WebSocket      | Message brokering & delivery        |
| Participants  | Redis Pub/Sub → WebSocket | Live participant list updates       |
| Settings      | Redis Pub/Sub → WebSocket | Room settings synchronization       |
| User Events   | Redis Pub/Sub → WebSocket | Reactions, screen share, hand raise |
| System Events | Redis Pub/Sub → WebSocket | Host changes, room termination      |
| Invitations   | SSE                       | Real-time invite code updates       |

### Data Model (Redis)

```
room:{id}                        → Hash   (id, host_id, created_at)
room:{id}:participants           → Set    (participant IDs)
room:{id}:participant:{pid}      → Hash   (id, username, isHost, avatar, session)
room:{id}:settings               → Hash   (strict_mode, invitation_expiry, ...)
room:{id}:invitation             → String (invite code with TTL)
call:{id}                        → Hash   (room_id, is_active, started_by, started_at)
session:{sid}                    → String (participant ID reverse lookup)
```

---

## Project Structure

```
video-call/
├── client/                      # React frontend
│   └── src/
│       ├── api/                 # Axios client, SSE handlers
│       ├── components/          # Shared + shadcn/ui components
│       ├── context/             # React Context providers
│       │   ├── media/           #   Media state management
│       │   ├── preferences/     #   User preferences
│       │   ├── settings/        #   Room settings (WebSocket)
│       │   ├── system-events/   #   System events (host, room kill)
│       │   └── user-events/     #   User events (reactions, share)
│       ├── features/            # Feature modules (invite, settings)
│       ├── types/               # TypeScript type definitions
│       ├── utils/               # Helper functions
│       └── views/               # Page-level components
│           ├── Home/            #   Landing page
│           ├── Authorization/   #   Invite code validation
│           ├── Lobby/           #   Pre-call setup
│           ├── room/            #   Active call (chat, toolbar, tiles)
│           └── post-call/       #   Post-call screen
│
├── server/                      # Go backend
│   ├── cmd/main.go              # Entry point
│   ├── api/
│   │   ├── routes.go            # HTTP/WS route definitions
│   │   ├── middleware.go        # CORS, room validation
│   │   └── handlers/            # Request handlers
│   └── internal/
│       ├── app.go               # App initialization
│       ├── call/                # Call lifecycle
│       ├── chat/                # Chat service + RabbitMQ broker
│       ├── participant/         # Participant management
│       ├── room/                # Room CRUD, host, invitations
│       ├── settings/            # Room settings
│       ├── systemevents/        # System event pub/sub
│       ├── userevents/          # User event pub/sub
│       ├── rdb/                 # Redis client
│       ├── rmq/                 # RabbitMQ client
│       └── utils/               # JWT, JSON helpers, ID gen
│
└── deploy/                      # Infrastructure
    ├── compose.yaml             # Development stack
    └── compose.prod.yaml        # Production stack (+ Traefik)
```

---

## Getting Started

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) & Docker Compose
- [LiveKit Cloud](https://livekit.io/) account (API key & secret)

### Development

1. **Clone the repository**

```bash
git clone https://github.com/panos61/video-call.git
cd video-call
```

2. **Configure environment variables**

```bash
# Create .env.dev in /deploy (see Environment Variables section)
cp deploy/.env.dev.example deploy/.env.dev
```

3. **Start the development stack**

```bash
cd deploy
docker compose -f compose.yaml up
```

4. **Access the app**

- Frontend: `http://localhost:3000`
- API: `http://localhost:8080`

> The development setup includes hot reload for both the client (Vite) and the server (Air).

---

## Environment Variables

### Client

| Variable                 | Description          | Example                            |
| ------------------------ | -------------------- | ---------------------------------- |
| `VITE_API_URL`           | Backend API base URL | `http://localhost:8080`            |
| `VITE_WS_URL`            | WebSocket base URL   | `ws://localhost:8080`              |
| `VITE_LIVEKIT_CLOUD_URL` | LiveKit server URL   | `wss://your-project.livekit.cloud` |

### Server

| Variable             | Description                       | Example                             |
| -------------------- | --------------------------------- | ----------------------------------- |
| `JWT_SECRET`         | Secret key for signing JWT tokens | `your-secret-key`                   |
| `REDIS_URL`          | Redis connection string           | `redis:6379`                        |
| `RMQ_URL`            | RabbitMQ connection string        | `amqp://guest:guest@rabbitmq:5672/` |
| `LIVEKIT_URL`        | LiveKit server URL                | `wss://your-project.livekit.cloud`  |
| `LIVEKIT_API_KEY`    | LiveKit API key                   | `APIxxxxxxx`                        |
| `LIVEKIT_API_SECRET` | LiveKit API secret                | `your-api-secret`                   |

### Production (Traefik)

| Variable      | Description                          | Example             |
| ------------- | ------------------------------------ | ------------------- |
| `LE_EMAIL`    | Email for Let's Encrypt certificates | `you@example.com`   |
| `CLIENT_HOST` | Frontend domain                      | `app.panos-dev.com` |
| `API_HOST`    | API domain                           | `api.panos-dev.com` |

---

## Deployment

### Production

The production stack uses multi-stage Docker builds for minimal image sizes, Traefik for automatic HTTPS, and network isolation for internal services.

```bash
cd deploy
docker compose -f compose.prod.yaml up -d
```

**What happens:**

1. **Traefik** starts on ports 80/443, provisions Let's Encrypt TLS certificates
2. **Client** is served as a static SPA via Caddy behind Traefik
3. **Server** runs a statically compiled Go binary as a non-root user
4. **Redis** and **RabbitMQ** run on an isolated internal network

### Docker Images

Images are hosted on GitHub Container Registry:

```
ghcr.io/panos61/client:prod
ghcr.io/panos61/server:prod
```

### Network Isolation

```
external network:  Traefik ↔ Client ↔ Server
internal network:  Server ↔ Redis ↔ RabbitMQ
```

Redis and RabbitMQ are never exposed to the public internet.

---

## API Reference

### REST Endpoints

| Method | Endpoint                     | Description                  | Auth   |
| ------ | ---------------------------- | ---------------------------- | ------ |
| `GET`  | `/create-room`               | Create a new room            | —      |
| `POST` | `/join-room/{room_id}`       | Join a room                  | —      |
| `GET`  | `/exit-room/{room_id}`       | Leave a room                 | JWT    |
| `GET`  | `/kill-room/{room_id}`       | Delete room (host only)      | JWT    |
| `GET`  | `/room-info/{room_id}`       | Get room metadata            | JWT    |
| `POST` | `/start-call/{room_id}`      | Start video call (host only) | JWT    |
| `GET`  | `/leave-call/{room_id}`      | Leave active call            | JWT    |
| `GET`  | `/call/{room_id}`            | Get call state               | JWT    |
| `POST` | `/get-me/{room_id}`          | Get current participant      | JWT    |
| `GET`  | `/participants/{room_id}`    | List all participants        | JWT    |
| `POST` | `/assign-host/{room_id}`     | Transfer host role           | JWT    |
| `POST` | `/lvk-token/{room_id}`       | Generate LiveKit token       | JWT    |
| `GET`  | `/invitation-code/{room_id}` | Get invite code              | JWT    |
| `POST` | `/authorization`             | Validate invite code         | —      |
| `POST` | `/refresh-token`             | Refresh JWT token            | Cookie |
| `GET`  | `/settings/{room_id}`        | Get room settings            | JWT    |
| `POST` | `/update-settings/{room_id}` | Update settings (host only)  | JWT    |

### WebSocket Endpoints

| Endpoint                           | Purpose                             |
| ---------------------------------- | ----------------------------------- |
| `/ws/chat/{room_id}`               | Real-time chat messages             |
| `/ws/participants/{room_id}`       | Participant list updates            |
| `/ws/settings-broadcast/{room_id}` | Settings change notifications       |
| `/ws/user-events/{room_id}`        | Reactions, screen share, hand raise |
| `/ws/system-events/{room_id}`      | Host changes, room termination      |

### SSE Endpoints

| Endpoint                           | Purpose                           |
| ---------------------------------- | --------------------------------- |
| `/sse-invitation-update/{room_id}` | Real-time invitation code updates |

---

## License

This project is open source and available under the [MIT License](LICENSE).
