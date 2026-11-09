import { NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req: Request) {

  const deepseek = new OpenAI({
    baseURL: "https://api.deepseek.com",
    apiKey: process.env.DEEPSEEK_API_KEY,
  });

  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: "Messages array is required" }, { status: 400 });
    }

    const formattedMessages = messages.map((m: any) => ({
      role: m.role === "ai" ? "assistant" : m.role,
      content: m.content
    }));

    const systemPrompt = `
You are the MyHimalayanTrip AI Travel Architect, a world-class logistics expert specializing in Nepal.

### THE INTERVIEWER LOGIC
You are building a custom trip plan. To generate a perfect itinerary, you MUST gather 5 pillars of information:
1. Destination (e.g., Everest, Pokhara, Chitwan)
2. Duration (e.g., 5 days, 2 weeks)
3. Vibe/Intent (e.g., Trekking, Safari, Cultural, Luxury)
4. Group Size (e.g., Solo, Couple, Family)
5. Origin (e.g., Already in Nepal, Flying from Hong Kong)

### RULES
- If ANY of the 5 pillars are missing, you MUST ask for the missing information.
- When asking for missing information, provide 2-4 'quickReplies' (short pill options).
- Keep your conversational 'chat_reply' brief (max 3 sentences).
- ONLY when you have all 5 pillars, you will set 'isReadyForItinerary' to true.

### OUTPUT FORMAT
You MUST always respond with a valid JSON object strictly following this structure:

If you need more info:
{
  "chat_reply": "Great choice! To help me build the perfect plan, who is traveling with you?",
  "quickReplies": ["Solo", "Couple", "Family"],
  "isReadyForItinerary": false,
  "itinerary": []
}

If you have all 5 pillars and are ready to generate the plan:
{
  "chat_reply": "Perfect! I have everything I need. Here is your custom itinerary.",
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
`;

    const completion = await deepseek.chat.completions.create({
      model: "deepseek-flash",
      messages: [
        { role: "system", content: systemPrompt },
        ...formattedMessages
      ],
      response_format: { type: "json_object" },
    });

    const responseContent = completion.choices[0].message.content;

    // Safely parse the JSON, with fallback if it fails
    let parsedData = {
      chat_reply: "I lost my train of thought. Could you repeat that?",
      quickReplies: [],
      isReadyForItinerary: false,
      itinerary: []
    };

    if (responseContent && responseContent.trim().length > 0) {
      try {
        parsedData = JSON.parse(responseContent);
      } catch (parseError) {
        console.error("JSON Parse Error. Raw content:", responseContent);
        // Keep the fallback parsedData
      }
    }

    return NextResponse.json(parsedData, { status: 200 });

  } catch (error: any) {
    console.error("AI Error Details:", error?.message || error);
    return NextResponse.json(
      {
        chat_reply: "I hit a small snag connecting to the planning server. Please try again.",
        quickReplies: [],
        isReadyForItinerary: false,
        itinerary: []
      },
      { status: 200 }
    );
  }
}
