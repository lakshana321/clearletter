/* Simple Express server for ClearLetter demo
   - Accepts an image upload
   - Sends a single request to Gemma 4 (when OPENAI_API_KEY is set)
   - Returns structured fields used by the frontend to populate 4 output cards

   NOTE: This demo tries to call the OpenAI Responses API with model "gemma-4".
   Provide OPENAI_API_KEY in the environment to actually call the API. If not set,
   the server returns a simulated Gemma response so the demo still works offline.
*/

require('dotenv').config();
const express = require('express');
const multer = require('multer');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Helper: build a simulated Gemma response (for demo without API key)
function simulatedGemmaResponse() {
  return {
    what_this_means: "Your health insurance needs more information before approving a claim.",
    what_you_need_to_do: "Call the phone number on the letter and provide the requested document (medical invoice).",
    deadline: "August 12, 2026",
    consequences: "If you do nothing, your claim may be denied and you could be billed.",
    phone_number: "(555) 555-1212",
    suggested_resources: [
      { name: "City Library - Help Desk", address: "123 Main St", phone: "(555) 555-0001" },
      { name: "Senior Center", address: "45 Oak Ave", phone: "(555) 555-0002" }
    ]
  };
}

async function callGemmaAPI(base64Image) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return simulatedGemmaResponse();
  }

  // Construct a compact prompt asking Gemma to return JSON with required fields.
  // The exact Responses API usage for images may vary; this is a best-effort demo payload.
  const payload = {
    model: "gemma-4",
    input: [
      {
        role: "user",
        content: [
          { type: "input_text", text: "Read the uploaded letter image and return ONLY a single JSON object with keys: what_this_means, what_you_need_to_do, deadline, consequences, phone_number (if any), suggested_resources (array of {name,address,phone}). Be concise." }
        ]
      },
      {
        role: "user",
        content: [
          { type: "input_image", image_url: `data:image/png;base64,${base64Image}` }
        ]
      }
    ],
    // Make assistant more likely to produce exactly parseable JSON
    temperature: 0.0,
    max_output_tokens: 800
  };

  const res = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`OpenAI API error: ${res.status} ${txt}`);
  }

  const json = await res.json();

  // Attempt to extract JSON object from the model output.
  // Different response shapes are possible; try a couple of heuristics.
  try {
    // 1) If the API returned structured output in json.output[0].content
    if (json.output && json.output.length > 0) {
      // search for text content and try parse
      for (const out of json.output) {
        if (out.content) {
          const txtParts = [];
          for (const c of out.content) {
            if (c.type === 'output_text' && c.text) txtParts.push(c.text);
            if (c.type === 'output_json' && c.json) return c.json;
          }
          const joined = txtParts.join('\n');
          try {
            return JSON.parse(joined);
          } catch (e) {
            // continue
          }
        }
      }
    }

    // 2) Fallback: if json.output_text exists
    if (json.output_text) {
      return JSON.parse(json.output_text);
    }
  } catch (e) {
    console.error('Failed to parse AI response as JSON:', e.message);
  }

  // 3) If all parsing fails, return a minimal structured fallback
  return {
    what_this_means: "(Could not parse model response)",
    what_you_need_to_do: "Call the number on the letter.",
    deadline: null,
    consequences: "Your claim may be delayed or denied.",
    phone_number: null,
    suggested_resources: []
  };
}

app.post('/api/analyze', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });

    const base64 = req.file.buffer.toString('base64');
    const result = await callGemmaAPI(base64);
    res.json({ ok: true, gemma: result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`ClearLetter demo running on http://localhost:${port}`));
