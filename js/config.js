/* NFTi Labs form endpoints.
   Change only DECK_BASE_URL if the deck preview host changes.

   Contact briefs POST to DECK_BASE_URL + "/api/briefs".
   Investor access requests POST to DECK_BASE_URL + "/api/access-requests".
   Resend posts to the same access-requests URL with action "resend".
*/
window.NFTI_CONFIG = {
  DECK_BASE_URL: "https://nfti-deck-preview.apps.grok.bot"
};
