// POST /api/auth   body: { action: "login" | "forgot" | "reset", ... }
const crypto = require("crypto");
const { redis, sha, checkLogin, savePassword, makeToken, readBody, clientIp, sendMail, OWNER_EMAIL } = require("./_lib");

const masked = () => OWNER_EMAIL.replace(/^(.{2}).*(@.*)$/, "$1*****$2");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const b = readBody(req);
  try {
    /* ---- login ---- */
    if (b.action === "login") {
      const k = "gs:tries:" + sha(clientIp(req));
      const n = await redis("INCR", k);
      if (n === 1) await redis("EXPIRE", k, 900);
      if (n > 10) return res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." });
      if (!(await checkLogin(b.id, b.password))) return res.status(401).json({ error: "Wrong email, phone or password" });
      await redis("DEL", k);
      return res.status(200).json({ token: makeToken() });
    }

    /* ---- forgot password: email a one-time link to the owner email ---- */
    if (b.action === "forgot") {
      const lock = await redis("SET", "gs:forgot-lock", "1", "EX", 60, "NX");
      if (!lock) return res.status(429).json({ error: "A reset email was just sent. Wait a minute before trying again." });
      const token = crypto.randomBytes(32).toString("hex");
      await redis("SET", "gs:reset:" + sha(token), "1", "EX", 900);
      const host = req.headers["x-forwarded-host"] || req.headers.host;
      const base = process.env.SITE_URL || "https://" + host;
      const link = base.replace(/\/$/, "") + "/?reset=" + token + "#owner";
      await sendMail("Reset your Golden Sip owner password",
        `<div style="font-family:Arial,sans-serif;max-width:480px">
          <h2 style="color:#b8862f">The Golden Sip</h2>
          <p>Someone asked to reset the owner password. Tap the button to choose a new one. The link works once and expires in 15 minutes.</p>
          <p><a href="${link}" style="background:#d4a257;color:#181310;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold">Reset password</a></p>
          <p style="color:#777;font-size:13px">If you did not ask for this, ignore this email. Your password stays the same.</p></div>`);
      return res.status(200).json({ ok: true, sentTo: masked() });
    }

    /* ---- reset password with the emailed token ---- */
    if (b.action === "reset") {
      const pw = String(b.password || "");
      if (pw.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });
      const key = "gs:reset:" + sha(String(b.token || ""));
      const ok = await redis("GET", key);
      if (!ok) return res.status(400).json({ error: "This reset link is invalid or has expired. Request a new one." });
      await redis("DEL", key);
      await savePassword(pw);
      return res.status(200).json({ ok: true });
    }
    res.status(400).json({ error: "Unknown action" });
  } catch (e) {
    const m = e.message || "";
    const msg = m === "DB_NOT_CONFIGURED" ? "Database not connected yet (see SETUP.md)"
      : m === "MAIL_NOT_CONFIGURED" ? "Email is not set up yet (add RESEND_API_KEY in Vercel)"
      : m.startsWith("MAIL_FAILED") ? "Could not send the email. Check the Resend setup." : "Server error";
    res.status(500).json({ error: msg });
  }
};
