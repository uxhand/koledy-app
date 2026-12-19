
const { createHttpClient } = require("@ably/pubsub-server");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  const key = process.env.ABLY_API_KEY?.trim();

  if (!key) {
    return res.status(500).json({
      error: "Brak ABLY_API_KEY w Vercelu"
    });
  }

  try {
    const clientId = req.query.clientId;

    if (!["koledy-tv", "koledy-pilot"].includes(clientId)) {
      return res.status(400).json({
        error: "Brak lub nieprawidlowy clientId"
      });
    }

    const ably = createHttpClient({ key });

    const token = await ably.auth.requestToken({
      clientId: clientId,
      capability: {
        "koledy:*": ["publish", "subscribe"]
      }
    });

    return res.status(200).json(token);

  } catch (error) {
    return res.status(500).json({
      error: "Ably authentication failed",
      message: error.message,
      code: error.code || null,
      statusCode: error.statusCode || null
    });
  }
};
