interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  requireDelivery?: boolean;
}

export async function sendEmail({ to, subject, html, requireDelivery = false }: SendEmailParams) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (requireDelivery) {
      return {
        success: false,
        error: "Email delivery is not configured. Set RESEND_API_KEY before sending email.",
      };
    }

    console.warn("[Resend Mail] No RESEND_API_KEY detected in environment. Simulating email dispatch:");
    console.log(`[Email to ${to}] Subject: ${subject}`);
    return { success: true, simulated: true };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || "NduLinka Telehealth <support@ndulinka.com>",
        to: [to],
        subject,
        html,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("[Resend Mail Error]:", data);
      return { success: false, error: data };
    }

    return { success: true, data };
  } catch (error: unknown) {
    console.error("[Resend Mail Network Error]:", error);
    return { success: false, error: error instanceof Error ? error.message : "Mail network error" };
  }
}
