// Public, test-mode Payment Links keyed by the map page and print size.
const sandboxLinks = {
};

const checkout = document.querySelector("[data-checkout-map]");
const isTestPreview = new URLSearchParams(window.location.search).get("checkout") === "test";
const links = sandboxLinks[checkout?.dataset.checkoutMap];

if (checkout && isTestPreview && links) {
  for (const button of checkout.querySelectorAll("[data-stripe-size]")) {
    const link = links[button.dataset.stripeSize];
    // Restrict the preview to Stripe-hosted test links. A live link stays hidden.
    if (typeof link !== "string" || !/^https:\/\/buy\.stripe\.com\/test_[a-zA-Z0-9]+$/.test(link)) continue;
    button.href = link;
    button.hidden = false;
  }
  if (checkout.querySelector("[data-stripe-size]:not([hidden])")) {
    checkout.querySelector("[data-stripe-test-note]").hidden = false;
  }
}
