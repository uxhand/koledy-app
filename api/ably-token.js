
const Ably = require("ably");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  const key = process.env.ABLY_API_KEY?.trim();

  if (!key) {
    return res.status(500).json({
      error: "Brak ABLY_API_KEY w Vercelu"
    });
  }

  try {
    const rest = new Ably.Rest({ key });

    const token = await rest.auth.requestToken({
      capability: {
        "koledy:*": ["publish", "subscribe"]
      }
    });

    return res.status(200).json(token);

  } catch (error) {
    console.error("Ably auth error:", error.code);

    return res.status(500).json({
      error: "Ably authentication failed",
      code: error.code || null,
      statusCode: error.statusCode || null
    });
  }
};
