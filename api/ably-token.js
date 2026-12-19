const Ably = require("ably");

module.exports = async (req, res) => {
  if (!process.env.ABLY_API_KEY) {
    res.status(500).json({ error: "Brak ABLY_API_KEY" });
    return;
  }
  const rest = new Ably.Rest(process.env.ABLY_API_KEY);
  const token = await rest.auth.createTokenRequest({
    capability: { "koledy:*": ["publish", "subscribe"] },
  });
  res.status(200).json(token);
};
