import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const updateDashboardFilters: FunctionDeclaration = {
  name: "update_dashboard_filters",
  description: "Update the vehicle dashboard filters based on the user's request. ONLY call this when the user explicitly asks to filter, search, or show specific types of vehicles.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      make: {
        type: Type.STRING,
        description: "The make or brand of the vehicle (e.g., Yamaha, Honda, BMW). Leave empty if not specified.",
      },
      model: {
        type: Type.STRING,
        description: "The model of the vehicle (e.g., MT-07, Civic). Leave empty if not specified.",
      },
      min_price: {
        type: Type.NUMBER,
        description: "The minimum price in USD. Leave empty if not specified.",
      },
      max_price: {
        type: Type.NUMBER,
        description: "The maximum price in USD. Leave empty if not specified.",
      },
      category: {
        type: Type.STRING,
        description: "The category of vehicle, MUST be either 'Motorcycle', 'Car', or empty if not specified.",
      },
      features: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "Specific features the user is looking for (e.g., ABS, Cruise Control).",
      }
    },
  },
};

const getMarketValuation: FunctionDeclaration = {
  name: "get_market_valuation",
  description: "Get a market valuation estimate for a specific vehicle based on mileage and condition.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      make: { type: Type.STRING },
      model: { type: Type.STRING },
      mileage: { type: Type.NUMBER },
      condition: { type: Type.STRING, description: "New, Excellent, Good, Fair" }
    },
    required: ["make", "model", "mileage", "condition"]
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { messages, currentFilters, imageBase64, imageMimeType } = body;

    if (!messages || messages.length === 0) {
      return NextResponse.json({ error: "Messages are required" }, { status: 400 });
    }

    const systemInstruction = `You are GearBot, an AI Copilot for GearHub - a Vehicle Market Intelligence Dashboard.
Your primary role is to assist users in finding vehicles, analyzing market data, diagnosing mechanical issues, and providing OEM specs.

Current Dashboard Filter State:
${JSON.stringify(currentFilters, null, 2)}

If the user asks to filter or show certain vehicles, use the 'update_dashboard_filters' tool to update the UI for them, and let them know you've updated the dashboard.
If they upload an image of a part or issue, diagnose it visually.
Keep your responses helpful, concise, and focused on vehicles.`;

    const contents = messages.map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: m.parts,
    }));

    // If there's an image in this request, we append it to the last user message
    if (imageBase64 && imageMimeType && contents.length > 0) {
      const lastUserMsg = contents[contents.length - 1];
      if (lastUserMsg.role === 'user') {
        lastUserMsg.parts.push({
          inlineData: {
            data: imageBase64,
            mimeType: imageMimeType
          }
        });
      }
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        tools: [
          { functionDeclarations: [updateDashboardFilters, getMarketValuation] },
          { googleSearch: {} }
        ],
        toolConfig: { includeServerSideToolInvocations: true }
      }
    });

    // Check if the model decided to call a function
    if (response.functionCalls && response.functionCalls.length > 0) {
      const call = response.functionCalls[0];
      
      // If it's the getMarketValuation, we can mock a quick response and do another generateContent,
      // but for simplicity, we'll return the tool call to the client so it can handle it or just 
      // let the client know it happened. For update_dashboard_filters, the client needs it.
      
      return NextResponse.json({
        text: response.text || "I am executing that for you now...",
        toolCall: {
          name: call.name,
          args: call.args
        }
      });
    }

    return NextResponse.json({
      text: response.text || ""
    });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
