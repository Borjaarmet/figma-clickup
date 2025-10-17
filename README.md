# ClickUp Project Automation

Transform Figma designs into structured ClickUp projects with AI-powered task planning.

## Features

- 🎨 **Beautiful Glass-Effect UI** - Modern interface with Tailwind CSS (no build process)
- 🤖 **AI Task Planning** - OpenAI generates structured task plans from Figma components
- 📋 **Automated ClickUp Creation** - Creates epics and subtasks with custom fields
- 📁 **Flexible Input** - Upload JSON files or fetch directly from Figma API
- ⚙️ **Smart Estimates** - Heuristic-based time estimation (HERO=6h, CARD=4h, etc.)

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your API keys:

```bash
cp .env.example .env
```

**Required:**
- `OPENAI_API_KEY` - Get from [OpenAI Platform](https://platform.openai.com/api-keys)
- `CLICKUP_TOKEN` - Get from ClickUp Settings > Apps > API

**Recommended:**
- `CLICKUP_SPACE_ID` - Use existing Space (or app will create one)
- `CLICKUP_LIST_ID` - Use existing List (or app will create one)

**Optional:**
- `FIGMA_TOKEN` - For fetching designs from Figma API
- `CF_COMPONENT_ID`, `CF_VARIANT`, `CF_ESTIMATE_H`, `CF_SLOT` - Custom field IDs

### 3. Start the Server

```bash
npm run dev
```

The app will be available at `http://localhost:5000`

> **Note**: For production, run `npm run build` then `npm start`

## Usage

### Option 1: Upload JSON File

1. Prepare a `figma_min.json` file (see `figma_min.example.json`)
2. Fill in the form:
   - **Client**: Client name
   - **Project**: Project name
   - **Slot**: Slot name
   - **Upload**: Select your JSON file
3. Click "Crear proyecto en ClickUp"

### Option 2: Use Figma API

1. Configure `FIGMA_TOKEN` in `.env`
2. Get your Figma File Key from the URL (e.g., `https://www.figma.com/file/FILE_KEY/...`)
3. Fill in the form with the File Key
4. Click "Crear proyecto en ClickUp"

## Figma JSON Structure

```json
{
  "pages": [
    {
      "name": "Home",
      "frames": [
        {
          "name": "Desktop",
          "components": [
            {
              "id": "hero-split",
              "variant": "image-left"
            }
          ]
        }
      ]
    },
    {
      "name": "Global",
      "components": [
        {
          "id": "navbar-basic",
          "variant": null
        }
      ]
    }
  ]
}
```

## How It Works

1. **Extract Components** - Reads Figma design structure (from JSON or API)
2. **Generate Plan** - OpenAI creates structured task plan with estimates
3. **Create Structure** - Creates epics (per page) and subtasks (per component) in ClickUp
4. **Set Fields** - Populates custom fields: component_id, variant, estimate_h, slot
5. **Return Results** - Shows summary, task count, and ClickUp URLs

## Estimation Heuristics

- HERO: 6 hours
- GRID_CARD: 4 hours
- FAQ: 3 hours
- NAVBAR: 3 hours
- FOOTER: 3 hours
- FORM: 5 hours
- GALLERY: 5 hours
- DEFAULT: 3 hours

## Tech Stack

- **Backend**: Node.js, Express, TypeScript (ESM)
- **Frontend**: Vanilla HTML/JS with Tailwind CDN (no build)
- **AI**: OpenAI GPT-5 with structured JSON output
- **APIs**: ClickUp API, Figma API (optional)

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | ✅ | OpenAI API key |
| `CLICKUP_TOKEN` | ✅ | ClickUp personal token |
| `CLICKUP_TEAM_ID` | ⚠️ | For creating new Spaces |
| `CLICKUP_SPACE_ID` | ⚠️ | Use existing Space |
| `CLICKUP_LIST_ID` | ⚠️ | Use existing List |
| `FIGMA_TOKEN` | ❌ | For Figma API access |
| `CF_COMPONENT_ID` | ❌ | Custom field ID |
| `CF_VARIANT` | ❌ | Custom field ID |
| `CF_ESTIMATE_H` | ❌ | Custom field ID |
| `CF_SLOT` | ❌ | Custom field ID |

## API Endpoint

### POST `/ui-create`

**Request (multipart/form-data):**
```
client: string
project: string
slot: { name: string }
figmaFileKey?: string
figmaMin?: string (JSON)
createSpace?: boolean
```

**Response:**
```json
{
  "summary": {
    "client": "Acme Corp",
    "project": "Website Redesign",
    "slot": "Sprint 1",
    "components_analyzed": 8,
    "tasks_generated": 8,
    "epics_created": 3
  },
  "created_count": 11,
  "space_id": "space_123",
  "list_id": "list_456",
  "epics": {
    "Home": "epic_789",
    "About": "epic_012"
  },
  "tasks": [
    {
      "id": "task_345",
      "name": "Epic: Home",
      "url": "https://app.clickup.com/..."
    }
  ]
}
```

## License

MIT
