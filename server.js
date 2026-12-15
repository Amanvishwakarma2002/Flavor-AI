import express from "express";
import dotenv from "dotenv";
import path from "path";

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createAgent } from "langchain";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { SerpAPI } from "@langchain/community/tools/serpapi";
import { z } from "zod";

dotenv.config();

const port = process.env.PORT || 3000;
const app = express();

app.use(express.json());

const __dirname = path.resolve();

// Check API key
if (!process.env.GOOGLE_API_KEY) {
  throw new Error("GOOGLE_API_KEY is missing in .env file");
}

// LLM Model
const model = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  maxOutputTokens: 2048,
  temperature: 0.7,
  apiKey: process.env.GOOGLE_API_KEY,
});

// Restaurant Menu Tool
const getMenuTool = new DynamicStructuredTool({
  name: "getMenuTool",

  description:
    "Returns today's restaurant menu for breakfast, lunch or dinner. Use this tool whenever the user asks about a menu.",

  schema: z.object({
    category: z.string().describe("Food category: breakfast, lunch or dinner"),
  }),

  func: async ({ category }) => {
    const menus = {
      breakfast: "Aloo paratha, Poha, Masala chai, Pasta",
      lunch: "Paneer butter masala, Dal fry, Jeera rice, Roti",
      dinner: "Veg biryani, Raita, Salad, Gulab jamun",
    };

    return menus[category.toLowerCase()] || "No menu found for that category.";
  },
});

// SerpAPI

const searchTool = new SerpAPI();

// Create Agent
const agent = createAgent({
  model,
  tools: [getMenuTool, searchTool],

  systemPrompt: `
        You are a helpful and intelligent AI assistant.

        Answer questions on any topic including programming,
        technology, education, science, general knowledge,
        restaurants and more.

        Use getMenuTool only for restaurant menu queries.
        Use search for current information, latest news,
        weather and real-time queries.

        For general questions, answer using your knowledge.
        Never restrict yourself to restaurant-related questions.    
    `,
});

console.log("SearchTool", searchTool.name);
console.log("search Tool description", searchTool.description);

// Frontend
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Chat API
app.post("/api/chat", async (req, res) => {
  const userInput = req.body.input;

  console.log("userInput:", userInput);

  try {
    // // Invoke Agent
    // const response = await agent.invoke({
    //     messages: [
    //         {
    //             role: "user",
    //             content: userInput
    //         }
    //     ]
    // });

    // console.log("Agent full Response:", response);

    // // Get final answer
    // const lastMessage = response.messages.at(-1);

    // return res.json({
    //     output: lastMessage.content
    // });

    const response = await agent.invoke({
      messages: [
        {
          role: "user",
          content: userInput,
        },
      ],
    });

    const lastMessage = response.messages.at(-1);

    let output = lastMessage.content;

    if (Array.isArray(output)) {
      output = output
        .map((item) => {
          if (typeof item === "string") {
            return item;
          }

          return item.text || item.content || JSON.stringify(item);
        })
        .join("\n");
    }

    return res.json({ output });
  } catch (err) {
    console.error("Error during agent execution:");
    console.error(err);

    res.status(500).json({
      output: err.message,
    });
  }

  // Try-catch handles errors during API execution.
});

// Start Server
app.listen(port, "0.0.0.0", () => {
  console.log(`Server is running on port ${port}`);
});

// Chat API
// app.post("/chat", async (req, res) => {

//     try {

//         const { input } = req.body;

//         if (!input || typeof input !== "string") {
//             return res.status(400).json({
//                 error: "Please enter a valid question."
//             });
//         }

//         const result = await agent.invoke({
//             messages: [
//                 {
//                     role: "user",
//                     content: input
//                 }
//             ]
//         });

//         const lastMessage = result.messages.at(-1);

//         res.json({
//             reply: lastMessage.content
//         });

//     } catch (error) {

//         console.error("Agent Error:", error);

//         res.status(500).json({
//             error: "Something went wrong."
//         });
//     }
// });

// Start Server

// import express from "express"
// import dotenv from "dotenv";
// import path from "path";

// import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
// import { createAgent } from "langchain";
// import { DynamicStructuredTool } from "@langchain/core/tools";
// import { ChatPromptTemplate } from "@langchain/core/prompts";
// import {z} from "zod";

// dotenv.config()
// const port = 3000;
// const app = express();
// app.use(express.json());

// const __dirname = path.resolve();

// const model = new ChatGoogleGenerativeAI({
//     model: "models/gemini-2.5-flash",
//     maxOutputTokens: 2048,
//     temprature: 0.7,
//     apiKey: process.env.GOOGLE_API_KEY
// })

// // Tools : Restaurant Menu tool
// const getMenuTool = new DynamicStructuredTool({
//     name: "getMenuTool",
//     description: "Returns the final answer for today's menu for the given category (breakfast, lunch, dinner). Use this tool to directly answer the user's menu question.",
//     // Schema is basically for the input from input kaha se arha hai ye schema define karrha hai
//     schema: z.object({
//         category: z.string().describe("Type of food. example - breakfast, lunch, dinner")
//     }),
//     func: async ({category}) =>{
//         const menus = {
//             breakfast:"Allo paaratha, poha, Masala chai, Pasta",
//             lunch: "paneer butter masala, dal fry, jeera rice, Roti",
//             dinner: "Veg biriyani, Raita, salad, gulab Jamun",
//         }
//         return menus[category.toLowerCase()] || "No menu found for that category.";
//     },

// })

// //Now at the 3rd step we have to create Agent using createToolCallingAgent

// const prompt = ChatPromptTemplate.fromMessages([
//     //prompt - meaning how AI has to behave. ki AI ko karna kya hai ye btata hai prompt.
//     //System - meaniing behaviour guide like what is AI - ki usko kya smjke kaam karna hai ki vo ek smart Restaurant Assistant hai
//     //human - user input.
//     //AI - lets suppose white paper. In which how AI Agent think,write and decide multiple things
//     ["system", "you are a helpful assistant that uses tools when needed"],
//     ["human", "{input}"],
//     ["ai", "{agent_scratchpad}"]
// ])

// //now AI agent is ready to recieve questions and decide.

// const agent = createAgent({
//     model,
//     tools: [getMenuTool],
//     systemPrompt:
//         "You are a helpful restaurant assistant. " +
//         "Use getMenuTool whenever a user asks about breakfast, lunch or dinner menu."
// });

// // it is basicaly use to execute prompt.
// const executor = await AgentExecutor.fromAgentAndTools({
//     agent,
//     tools: [getMenuTool],
// })

// app.get("/",(req,res)=>{
//     res.sendFile(path.join(__dirname, 'public', 'index.html'));
// })

// app.listen(port,()=>{
//     console.log(`Server is running on port http://localhost:$(port)`);
// })
