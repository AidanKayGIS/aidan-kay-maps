const byId = id => document.getElementById(id);
const visitKey = "map-drawer-visit";
const message = text => { byId("status").textContent = text; };
function enter() {
  try { sessionStorage.setItem(visitKey, "1"); } catch {}
}
byId("guest").addEventListener("click", enter);
byId("continue").addEventListener("click", enter);
const form = byId("email-form");
const config = window.mapDrawerAuth;
let client;
let busy = false;
async function auth() {
  if (!config?.url || !config.publishableKey) throw new Error("Email accounts are not available yet. You can continue as a guest.");
  if (!client) {
    const { AuthClient } = await import("./auth-client.js");
    client = new AuthClient({
      url: config.url + "/auth/v1",
      headers: { apikey: config.publishableKey },
      storageKey: "map-drawer-auth",
      flowType: "pkce",
      detectSessionInUrl: true
    });
    client.onAuthStateChange((_event, session) => {
      form.hidden = !!session;
      byId("instructions").hidden = !!session;
      byId("signed").hidden = !session;
      byId("account-title").textContent = session ? "Your account" : "Sign in or sign up";
      if (session) message("Signed in as " + session.user.email);
    });
  }
  return client;
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (busy) return;
  busy = true;
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    const service = await auth();
    const { error } = await service.signInWithOtp({
      email: byId("email").value.trim(),
      options: { shouldCreateUser: true, emailRedirectTo: new URL("account.html", location.href).href }
    });
    if (error) throw error;
    message("Check your inbox. Open the sign-in link in this browser to continue.");
  } catch (error) { message(error.message || "Email sign-in is unavailable. Please try again."); }
  finally { busy = false; button.disabled = false; }
});
byId("logout").addEventListener("click", async () => {
  try {
    const { error } = await (await auth()).signOut({ scope: "local" });
    if (error) throw error;
    message("You have signed out.");
  } catch { message("Sign-out did not finish. Please try again."); }
});
if (config?.url && config.publishableKey) {
  try {
    const service = await auth();
    const { error } = await service.initialize();
    if (error || new URLSearchParams(location.search).has("error") || location.hash.includes("error="))
      message("This sign-in link could not be used. Request a new one in this browser.");
  } catch { message("Email sign-in is unavailable. You can continue as a guest."); }
}
