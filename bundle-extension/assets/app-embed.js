document.addEventListener('DOMContentLoaded', function () {
  const embed = document.getElementById('my-app-embed');
  if (!embed) return;

  const apiKey = embed.dataset.apiKey;
  const shopDomain = embed.dataset.shopDomain;

  // Render widget or UI
  embed.innerHTML = `
    <div style="padding: 1rem; background-color: #f9f9f9; border: 1px solid #ccc; font-family: sans-serif;">
       Shopify App Loaded!<br>
       Shop: <strong>${shopDomain}</strong>
    </div>
  `;
});
