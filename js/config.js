/* NFTi Labs public-site endpoints.
   Edit this file only when the deck preview request URL is known.

   DECK_REQUEST_ENDPOINT
     Full URL of the deck PREVIEW app request endpoint.
     The investors form posts name, email, company, role, reason, and confidentiality here.
     Leave empty until the deck gate agent publishes the path. The form then shows a
     configuration error instead of pretending the request was stored.

   DECK_RESEND_ENDPOINT
     Full URL of the deck PREVIEW app "resend my link" endpoint.
     If empty, the resend form posts to DECK_REQUEST_ENDPOINT with action=resend.

   Known deck preview origin (private; path not yet confirmed):
     https://nfti-labs-preview.apps.grok.bot
*/
window.NFTI_CONFIG = {
  DECK_REQUEST_ENDPOINT: "",
  DECK_RESEND_ENDPOINT: "",
  BRIEF_ENDPOINT: "/api/brief",
  BRIEF_FALLBACK: "https://formsubmit.co/ajax/agarza@nftilabs.com"
};
