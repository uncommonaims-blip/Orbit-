import { ModuleLifecycle } from "../core/module-lifecycle.js";

/** Owns the iframe/session, startup deadline and strategic pause, never vehicle simulation. */
export class RoverHost {
  constructor(app, { beforeDeploy = () => {} } = {}) {
    this.app = app; this.beforeDeploy = beforeDeploy;
    this.host = null; this.frame = null; this.channel = null; this.lifecycle = null;
    this.pending = null; this.target = null; this.pausedBefore = false; this.theme = null;
    this.stage = "Starting flight systems"; this.notice = ""; this.disposed = false;
  }
  showNotice(text, scope) {
    const element = document.getElementById("landingNotice");
    if (!element) return;
    this.notice = text; element.textContent = text; element.style.display = "block";
    if (scope) scope.timeout(() => this.clearNotice(text), 6000);
  }
  clearNotice(text = this.notice) {
    const element = document.getElementById("landingNotice");
    if (element && text && element.textContent === text) {element.style.display = "none";this.app.persistence.presentStatus?.();}
  }
  warm() {
    if (this.disposed || this.host) return;
    this.host = document.createElement("section"); this.host.id = "integratedMission"; this.host.hidden = true;
    this.host.innerHTML = '<div class="missionTransit"><strong>R-77</strong><p>Preparing deployment</p><button>Return to command</button></div>';
    this.host.querySelector("button").onclick = () => this.suspend();
    document.body.append(this.host);
    this.load();
  }
  load() {
    this.lifecycle?.dispose(); this.channel?.close();
    // A new browsing context on retry makes delayed messages from the old frame unusable.
    this.frame?.remove(); this.frame = document.createElement("iframe");
    this.frame.title = "R-77 planetary mission"; this.frame.allow = "fullscreen; autoplay"; this.frame.loading = "eager";
    this.host.prepend(this.frame); this.stage = "Starting flight systems";
    this.session = [...crypto.getRandomValues(new Uint32Array(4))].map(n=>n.toString(16).padStart(8,"0")).join("");
    const frame = this.frame, revision = this.app.buildRevision;
    this.lifecycle = new ModuleLifecycle({
      initialize: ({scope}) => new Promise((resolve, reject) => {
        this.channel = globalThis.OrbitProtocol.createChannel({
          peer: frame.contentWindow, origin: location.origin, session:this.session, revision,
          receive:["orbit-ready","orbit-boot-progress","orbit-rover-fault","orbit-mission-applied","orbit-mission-ack","orbit-liberated","orbit-disposed"],
          onMessage: packet => {
            if (packet.type === "orbit-rover-fault") { reject(new Error(packet.reason)); this.lifecycle.fail(new Error(packet.reason)); return; }
            if (packet.type === "orbit-boot-progress") {
              this.stage = packet.label;
              if (this.pending) this.showNotice("R-77 · " + this.stage + " · " + Math.round(packet.progress) + "% · deployment queued");
            }
            if (packet.type === "orbit-ready") resolve();
            if (packet.type === "orbit-mission-applied" && this.target && packet.id === this.app.commands.destination(this.target)?.id)
              this.host.querySelector("p").textContent = packet.mode + " · " + packet.colonies + " infestation colonies";
            if (packet.type === "orbit-liberated" && this.lifecycle.state === "active" &&
                this.app.commands.completeMission(this.target, packet.id))
              this.host.querySelector("p").textContent = this.target.allied ? "Alliance established · resource access granted" : "Planet liberated";
          },
        });
        scope.own(() => this.channel?.close());
        frame.src = "./assets/R77_rapier_lab.html?v=stage2&mission=preload&session=" + this.session + "&build=" + encodeURIComponent(revision);
      }),
      activate: () => this.channel.send("orbit-active",{active:true}),
      suspend: () => this.channel?.send("orbit-active",{active:false}),
      dispose: () => { this.channel?.send("orbit-dispose"); this.channel?.close(); },
      failure: error => this.recover(error),
    }, {timeout:90000});
    this.lifecycle.initialize().then(() => {
      if (this.disposed) return;
      this.clearNotice(); this.host.querySelector("p").textContent = "R-77 ready";
      this.channel.send("orbit-active",{active:false});
      if (this.pending) { const target = this.pending; this.pending = null; this.deploy(target); }
    }).catch(() => {}); // Failure is surfaced through the recovery hook, preserving strategic gameplay.
  }
  deploy(target) {
    if (this.disposed) return;
    if (!target) { alert("Select a destination planet on the tactical display first."); return; }
    if (this.app.campaign.gameOver || this.app.terrestrial.surfacePlanet || !this.app.campaign.planets.includes(target)) return;
    this.beforeDeploy(); this.warm();
    if (this.lifecycle.state === "failed") this.load();
    if (!["ready","suspended","active"].includes(this.lifecycle.state)) {
      this.pending = target; this.showNotice("R-77 · " + this.stage + " · deployment queued"); return;
    }
    const mission = this.app.commands.destination(target); if (!mission) return;
    this.target = target;
    this.host.querySelector("strong").textContent = mission.mode.toUpperCase().replaceAll("-"," ") + " · " + target.name.toUpperCase();
    if (this.host.hidden) this.pausedBefore = this.app.session.paused;
    if (!this.app.session.paused) document.getElementById("pausePlay").click();
    this.host.hidden = false;
    if (this.app.lifecycle?.state === 'active') this.app.lifecycle.suspend();
    this.theme?.release(); this.theme = this.app.services.audio.requestTheme("rover-host",target.cubeInfection>0?"liberation":"surface");
    this.channel.send("orbit-destination",mission); this.lifecycle.activate();
  }
  suspend() {
    if (!this.host || this.host.hidden) return;
    this.host.hidden = true; this.theme?.release(); this.theme = null;
    this.lifecycle?.suspend();
    if (this.app.lifecycle?.state === 'suspended') this.app.lifecycle.activate();
    if (!this.pausedBefore && this.app.session.paused) document.getElementById("pausePlay").click();
  }
  recover(error) {
    this.suspend(); this.pending = null; this.target = null;
    this.theme?.release(); this.theme = null;
    this.channel?.close();
    if (this.frame) this.frame.src = "about:blank";
    this.showNotice("R-77 unavailable · " + this.stage + " · strategic session preserved · deploy again to retry", this.app.services.scope);
    console.warn("R-77 recovery", error.message || String(error));
  }
  dispose() {
    if (this.disposed) return;
    this.suspend(); this.disposed = true; this.lifecycle?.dispose(); this.channel?.close();
    this.host?.remove(); this.pending = null; this.target = null;
  }
}
