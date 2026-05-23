const express = require("express");
const ironpayWebhookService = require("../services/ironpayWebhookService");

const router = express.Router();

router.post("/ironpay", (req, res) => {
  try {
    const receivedKey =
      req.headers["x-webhook-secret"] ||
      req.headers["x-ironpay-secret"] ||
      req.query.key ||
      req.body?.key;

    ironpayWebhookService.validateWebhookKey(receivedKey);
    const result = ironpayWebhookService.processWebhook(req.body);

    return res.json({
      ok: true,
      payment: result,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      error: error.message || "Erro ao processar webhook.",
    });
  }
});

module.exports = router;
