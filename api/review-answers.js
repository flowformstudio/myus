// Receives answers from a review / questions page and posts them to Slack.
// Needs the env var SLACK_REVIEW_WEBHOOK_URL (a Slack incoming webhook URL).
//
// One entry per live question page: the page's private key -> the Slack message title.
// To send a new round of questions: copy review-templates/review-page-template.html to
// design-system/review-<new key>.html, put the same key in its fetch() call, give it a new
// localStorage KEY, and add the key here. To retire a page, delete its entry and its file.
const REVIEWS = {
  // '002b6094c496': 'MyUS Design System review: answers received',  (retired 2026-12-04, answered)
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  const hook = process.env.SLACK_REVIEW_WEBHOOK_URL;
  if (!hook) return res.status(503).json({ ok: false, error: 'not configured' });
  const body = typeof req.body === 'string' ? safeParse(req.body) : (req.body || {});
  const text = String(body.text || '').trim();
  if (body.website) return res.status(200).json({ ok: true }); // honeypot field, bots only
  const title = Object.prototype.hasOwnProperty.call(REVIEWS, body.key) ? REVIEWS[body.key] : null;
  if (!title) return res.status(403).json({ ok: false, error: 'forbidden' });
  if (!text || text.length > 12000) return res.status(400).json({ ok: false, error: 'bad text' });
  try {
    const r = await fetch(hook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: ':memo: *' + title + '*\n```' + text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/```/g, "'''") + '```' }),
    });
    if (!r.ok) return res.status(502).json({ ok: false, error: 'slack ' + r.status });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ ok: false, error: 'send failed' });
  }
};
function safeParse(s) { try { return JSON.parse(s); } catch (e) { return {}; } }
