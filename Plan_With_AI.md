# AI_CONTEXT_PLANWITH_AI.md — PlanWithAI Feature Context

This document explains the architecture, logic, and data flow for the MyHimalayanTrip AI Travel Planner.

**Last updated:** 2026-11-09

---

## 1. FEATURE OVERVIEW

**What it does:** An AI-powered travel planner that interviews the user, generates a custom day-by-day itinerary for Nepal, plots the days on a Mapbox map, and allows the user to save the plan to their profile.

**Models used:** DeepSeek (`deepseek-flash`) via the OpenAI SDK.

**Architecture:** Split-screen UI (Chat on Left, Canvas on Right).

---

## 2. FILE STRUCTURE
app/
├── PlanWithAI/
│ ├── page.tsx ← Landing page (search box + inspiration cards)
│ └── chat/
│ └── [id]/
│ └── page.tsx ← The main AI chat interface
├── Profile/
│ └── plans/
│ ├── page.tsx ← "My Trips" (list of saved plans)
│ └── [id]/
│ └── page.tsx ← Read-only view of a saved trip
├── api/
│ ├── ai/chat/route.ts ← DeepSeek API call + System Prompt
│ └── plans/save/route.ts ← Saves itinerary to database
└── components/
└── plans/
└── SavedPlanView.tsx ← Read-only Map + Timeline component

text

---

## 3. THE URL FLOW

1. **Landing (`/PlanWithAI`):** User types a prompt (e.g., "3 days in Pokhara").
2. **Redirect:** Generates a `crypto.randomUUID()` (e.g., `abc123`), saves the prompt to `localStorage` under `mht_prompt_abc123`, and redirects to `/PlanWithAI/chat/abc123?view=chat`.
3. **Chat Page:** Loads the draft from `localStorage` using the `id`.
4. **Save:** Redirects to `/Profile/plans`.
5. **View Saved:** Clicking a saved card goes to `/Profile/plans/[id]`.

---

## 4. THE AI LOGIC (THE "INTERVIEWER")

The AI is instructed via the System Prompt in `app/api/ai/chat/route.ts` to gather **5 Pillars** before generating an itinerary:
1. Destination (e.g., Everest, Pokhara)
2. Duration (e.g., 5 days)
3. Vibe/Intent (e.g., Trekking, Safari, Luxury)
4. Group Size (e.g., Solo, Couple, Family)
5. Origin (e.g., Already in Nepal, Flying from HK)

### The JSON Output Contract:
The AI **must** return valid JSON in this exact format:

**When missing info:**
```json
{
  "chat_reply": "Where are you flying from?",
  "quickReplies": ["Hong Kong", "UK", "USA"],
  "isReadyForItinerary": false,
  "itinerary": []
}
When ready:

json
{
  "chat_reply": "Here is your plan!",
  "quickReplies": [],
  "isReadyForItinerary": true,
  "itinerary": [
    {
      "day": 1,
      "title": "Arrival in Kathmandu",
      "desc": "Arrive at the airport...",
      "alt": "1,400m",
      "time": "Rest",
      "lat": 27.7172,
      "lng": 85.3240
    }
  ]
}
5. THE FRONTEND LOGIC
State Management
The chat page uses localStorage to persist the conversation:

Key: mht_chat_{id}

Value: { messages, itinerary, isReady }

Key: mht_prompt_{id} (only stores the initial text for the title)

The UI States
Idle State: Left side shows chat. Right side shows "Your itinerary will appear here" with tips. isReady = false.

Generating State: Left side shows animated loading text ("Digging into the details..."). Right side stays Idle.

Ready State: Left side shows chat. Right side shows the Map + Timeline. isReady = true.

The Mobile vs. Desktop Split
Desktop: Chat is fixed at 400px on the left. Map + Timeline take the remaining space (split 45% / 55%).

Mobile: Uses a mobileView state ('itinerary' | 'map' | 'chat').

Chat is hidden unless mobileView === 'chat'.

Itinerary is shown by default.

Map covers the full screen when mobileView === 'map', with the day cards scrolling horizontally at the bottom.

Sticky sub-header toggles between "View on Map" and "Close Map".

6. THE MAPBOX LOGIC
Token: process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN

Pin Colors:
Active Day or "All Days": #0284c7 (Sky-600)

Inactive: #64748b (Slate-500)

Auto-Zoom:
When "All Days" is selected, the map uses mapboxgl.LngLatBounds to calculate a bounding box around all pins and calls map.fitBounds(). This ensures every pin is visible on the first load.

7. THE DATABASE LOGIC
The Table: SavedPlan
prisma
model SavedPlan {
  id             String   @id @default(cuid())
  userId         String
  title          String
  itinerary      Json
  createdAt      DateTime @default(now())
}
Saving a Plan:
User clicks "Save Plan" on the chat page.

POST /api/plans/save is called with { title, itinerary }.

The API verifies the session via Auth.js.

It creates a new row in the SavedPlan table.

The frontend redirects to /Profile/plans.

8. KNOWN LIMITATIONS / FUTURE IMPROVEMENTS
Context Summary: Currently, the contextSummary field in SavedPlan is unused. For future edits (e.g., "Make Day 2 easier"), the AI will need the existing itinerary JSON as context.

Image Generation: The day cards currently use random Unsplash images based on the day number. In the future, these should be AI-selected or matched to real photos from the database.

Permit Linking: The AI does not yet output permit requirements. In the future, the System Prompt should include requiredPermits: ["sagarmatha-national-park", "tims-card"] so we can link to the Permit pages.

Rate Limiting: The API route has no rate limiting. If someone spams the chat, it will hit DeepSeek's limits.

9. HOW TO TEST
Go to http://localhost:3000/PlanWithAI.

Type "I want to go to Pokhara" and hit Enter.

The AI should ask "How many days?" with clickable pills.

Click a pill.

Continue until the AI generates the map and timeline.

Click Save Plan.

Go to /Profile/plans and verify the plan is there.

Click the plan to see the read-only view.

10. THE SYSTEM PROMPT (EXACT TEXT)
The exact System Prompt used in app/api/ai/chat/route.ts is critical. It must include the 5 pillars, the JSON format rules, and the isReadyForItinerary boolean. Do not change the JSON structure without updating the frontend Message and DayPlan types.

text

**Save this to your project root as `AI_CONTEXT_PLANWITH_AI.md`.**

Now that we have this documented, we can safely deploy, or move on to the next feature (like Destinations, or filling the Treks content). **What would you like to do next?**