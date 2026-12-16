/**
 * Vercel Serverless Function: /api/chat
 *
 * Acts as a secure proxy between your frontend (index.html) and the Gemini API.
 * Your GEMINI_API_KEY is stored safely in Vercel's Environment Variables and is
 * never exposed to the browser.
 */

module.exports = async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: { message: "Method not allowed. Use POST." } });
  }

  // Read the API key from Vercel Environment Variables
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: { message: "Server misconfiguration: GEMINI_API_KEY is not set." }
    });
  }

  try {
    const { contents, systemInstruction } = req.body || {};

    // Validate request payload
    if (!Array.isArray(contents) || contents.length === 0) {
      return res.status(400).json({
        error: { message: "Invalid request: 'contents' must be a non-empty array." }
      });
    }

    // Use a stable Gemini Flash model (can be overridden via GEMINI_MODEL env var)
    const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

    // Build payload for the Gemini REST API
    const payload = { contents };
    if (systemInstruction) {
      payload.systemInstruction = systemInstruction;
    }

    // Forward the request to Google's Gemini API
    const upstreamResponse = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await upstreamResponse.json().catch(() => ({}));

    // Return the exact status and JSON response to the frontend
    return res.status(upstreamResponse.status).json(data);
  } catch (err) {
    console.error("Error calling Gemini API:", err);
    return res.status(500).json({
      error: { message: "Internal server error while contacting Gemini API." }
    });
  }
};