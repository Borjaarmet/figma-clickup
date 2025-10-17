# ClickUp Project Automation

## Overview

A developer productivity tool that transforms Figma design files into structured ClickUp project tasks using AI-powered planning. The application accepts Figma component data (via JSON upload or Figma API), uses OpenAI to generate a normalized task plan, and automatically creates epics and subtasks in ClickUp with custom field mappings. Built as a single-page web application with a modern glass-effect UI.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18+ with TypeScript, built using Vite
- **Routing**: Wouter for lightweight client-side routing
- **UI Library**: Radix UI primitives with shadcn/ui components
- **Styling**: Tailwind CSS with custom design tokens
  - Glass-effect cards with backdrop blur
  - Dark mode with gradient backgrounds (violet to blue)
  - Custom color system using HSL values with CSS variables
- **State Management**: TanStack Query (React Query) for server state
- **Form Handling**: React Hook Form with Zod resolvers

**Design Rationale**: The application follows Material Design principles enhanced with custom glass-morphism effects for a modern, productivity-focused interface. The design system uses CSS variables for theming, enabling consistent styling across components without build-time overhead.

### Backend Architecture
- **Runtime**: Node.js 18+ with ES Modules
- **Framework**: Express.js with TypeScript
- **API Style**: RESTful with JSON payloads
- **File Upload**: Multer middleware for handling Figma JSON uploads
- **Development**: tsx for TypeScript execution, Vite for HMR in development

**Key Endpoints**:
- `POST /ui-create` - Main automation endpoint accepting client/project metadata, Figma data (file upload or API key), and ClickUp configuration

**Design Rationale**: Express provides a minimal, flexible foundation for the single-endpoint architecture. The server handles orchestration between three external services (Figma, OpenAI, ClickUp) with clear separation of concerns through service modules.

### AI Integration (OpenAI)
- **Service**: OpenAI API with GPT models
- **Purpose**: Transform Figma component data into structured task plans
- **Input**: Array of Figma components with page/id/variant metadata
- **Output**: Normalized task structure with:
  - Title, component_id, variant
  - Heuristic-based time estimates (hero=6h, card=4h, etc.)
  - Default assignee and status
  - Parent epic mapping to Figma pages

**Design Rationale**: AI acts as the intelligence layer to interpret design components as actionable development tasks. Heuristic estimates provide initial planning values that can be refined manually in ClickUp.

### External Dependencies

#### Database
- **ORM**: Drizzle with PostgreSQL dialect
- **Provider**: Neon Database (serverless PostgreSQL)
- **Schema**: Minimal user authentication schema (users table with username/password)
- **Migration**: Drizzle Kit for schema management

**Current State**: Database infrastructure is configured but minimally utilized. The main application flow doesn't require persistence - it's a stateless automation tool. User schema exists for potential future authentication.

#### Third-Party APIs

**Figma API** (Optional)
- **Purpose**: Fetch design file data when Figma File Key is provided
- **Authentication**: Bearer token (FIGMA_TOKEN)
- **Endpoint**: `GET https://api.figma.com/v1/files/{key}`
- **Fallback**: JSON file upload if API token not configured

**OpenAI API** (Required)
- **Purpose**: Generate task plans from component data
- **Authentication**: API Key (OPENAI_API_KEY)
- **Model**: Configurable, defaults to latest GPT model
- **Service Module**: `server/services/openai.ts`

**ClickUp API** (Required)
- **Purpose**: Create project structure (epics, subtasks, custom fields)
- **Authentication**: Personal Access Token (CLICKUP_TOKEN)
- **Base URL**: `https://api.clickup.com/api/v2`
- **Hierarchy**: Team → Space → Folder → List → Tasks
- **Custom Fields**: Optional IDs for component_id, variant, estimate_h, slot

**Service Rationale**: Each external service is encapsulated in dedicated modules (`services/figma.ts`, `services/openai.ts`, `services/clickup.ts`) with clear input/output contracts. This enables independent testing and easy service replacement.

#### Development & Build Tools
- **Vite Plugins**: 
  - `@replit/vite-plugin-runtime-error-modal` - Development error overlay
  - `@replit/vite-plugin-cartographer` - Replit-specific tooling
  - `@replit/vite-plugin-dev-banner` - Development environment indicators
- **Build Process**: 
  - Client: Vite bundles React app to `dist/public`
  - Server: esbuild bundles Express app to `dist/index.js`
- **Type Checking**: TypeScript with path aliases (@/, @shared/, @assets/)

#### Environment Configuration
- **Required Variables**: OPENAI_API_KEY, CLICKUP_TOKEN
- **Optional Variables**: FIGMA_TOKEN, CLICKUP_SPACE_ID, CLICKUP_LIST_ID, custom field IDs
- **Security Model**: All API keys stored server-side, never exposed to client