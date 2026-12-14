
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;

    if (!secretKey) {
      return res.status(500).json({ error: "Paystack is not configured" });
    }

    const { email, amount, customer_name, phone } = req.body || {};

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Enter a valid email address" });
    }

    const nairaAmount = Number(amount);

    if (!Number.isFinite(nairaAmount) || nairaAmount <= 0) {
      return res.status(400).json({ error: "Enter a valid payment amount" });
    }

    const amountInPesewas = Math.round(nairaAmount * 100);

    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email,
        amount: amountInPesewas,
        currency: "GHS",
        callback_url: "https://primepaycash.vercel.app/deposit.htm?paystack=returned",
        metadata: {
          customer_name: customer_name || "",
          phone: phone || "",
          platform: "PrimePay"
        }
      })
    });

    const result = await response.json();

    if (!response.ok || !result.status) {
      return res.status(400).json({
        error: result.message || "Could not initialize payment"
      });
    }

    return res.status(200).json({
      authorization_url: result.data.authorization_url,
      reference: result.data.reference
    });

  } catch (error) {
    return res.status(500).json({ error: "Payment initialization failed" });
  }
}
