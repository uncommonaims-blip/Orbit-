/** Persistence reports status through the existing interface notice; the repository never touches the DOM. */
export function createPersistenceNotice(app) {
  let notice = "", recovered = false;
  const messages = {
    unrecoverable:"Campaign save could not be restored · original data protected · use Restart only to begin a new campaign",
    protected:"Campaign save could not be restored · original data protected · use Restart only to begin a new campaign",
    unavailable:"Campaign storage unavailable · progress cannot be saved · keep this tab open",
    "write-failed":"Campaign save failed · previous save retained · keep this tab open while storage recovers",
    "archive-failed":"Campaign recovery copy could not be written · original save remains protected",
    "invalid-snapshot":"Campaign save failed validation · previous save retained",
  };
  const present = () => {
    if (document.getElementById("orbitSplash")) return;
    const element = document.getElementById("landingNotice"); if (!element) return;
    if (element.style.display !== "none" && element.textContent.startsWith("R-77")) return;
    const status = app.persistence.status;
    const message = messages[status?.state] || (recovered ? "Campaign restored from recovery copy" : "");
    if (message) {
      notice = message; element.textContent = message; element.style.display = "block";
      if (recovered && !messages[status?.state]) {
        recovered = false;
        app.services.scope.timeout(() => {if (element.textContent === message) element.style.display = "none";},6000);
      }
    } else if (notice && element.textContent === notice) {element.style.display = "none";notice = "";}
  };

  return Object.freeze({present,update(status) {if (status.state === "recovered") recovered = true;present();}});
}
