import { UsersRound, Copy, Link2, X, Mic, MicOff, Trophy } from "lucide";
import "./room-peer.css";

// Codes and messages are held in memory and discarded on disconnect.
export function roomPeer(root, { el, btn, signal, notice, focusMinutes }) {
  const panel = el(root, "details", null, "room-peer");
  el(panel, "summary", "Study with a partner");
  el(
    panel,
    "p",
    "Invite one person you trust. Exchange connection codes through a separate channel. Messages and optional voice are direct, temporary and unmoderated. Closing the room disconnects the session and clears messages.",
  );
  el(
    panel,
    "p",
    "Connection codes can reveal network addresses. A Google STUN server helps locate a route and receives network information. Some networks block direct connections. Never share a code publicly or send personal information.",
    "peer-disclosure",
  );
  const id = crypto.randomUUID();
  const card = el(panel, "div", null, "peer-card");
  const header = el(card, "div", null, "row peer-heading");
  el(header, "strong", "Partner connection");
  const status = el(header, "small", "Not connected");
  status.role = "status";
  el(
    card,
    "small",
    "This session ID · " + id + " · It is not a verified identity.",
  );
  const buttons = el(card, "div", null, "row peer-open");
  const create = btn(
    buttons,
    "Create invite",
    () => begin("offer"),
    UsersRound,
    "primary",
  );
  const join = btn(buttons, "Join with code", () => begin("answer"), Link2);
  const exchange = el(card, "div", null, "peer-exchange");
  const directions = el(exchange, "p");
  const remoteLabel = el(exchange, "label", "Partner’s code");
  const remote = el(remoteLabel, "textarea");
  remote.ariaLabel = "Partner connection code";
  remote.maxLength = 30000;
  const apply = btn(exchange, "Connect", () => connect(), Link2, "primary");
  const outputLabel = el(exchange, "label", "Your code");
  const output = el(outputLabel, "textarea");
  output.ariaLabel = "Your connection code";
  output.readOnly = true;
  const copy = btn(
    exchange,
    "Copy code",
    async () => {
      try {
        await navigator.clipboard.writeText(output.value);
        notice("Code copied. Share it only with your study partner.");
      } catch {
        output.focus();
        output.select();
        notice("Select and copy the code.");
      }
    },
    Copy,
  );
  const stop = btn(card, "Disconnect", () => end(), X);
  const chat = el(card, "div", null, "peer-chat");
  const voiceInfo = el(chat, "p", "Voice is off. Each person chooses whether to share their microphone. Audio goes directly to your partner; Orbit does not record it.");
  const voiceStatus = el(chat, "p", "Microphone off", "peer-voice-status");
  voiceStatus.setAttribute("role", "status");
  const voiceControls = el(chat, "div", null, "row peer-voice-controls");
  const voiceOn = btn(voiceControls, "Turn on microphone", () => startVoice(), Mic);
  const voiceOff = btn(voiceControls, "Turn off microphone", () => stopVoice(), MicOff);
  voiceOff.hidden = true;
  const audio = el(chat, "audio");
  audio.autoplay = true;
  audio.controls = true;
  audio.ariaLabel = "Partner audio";
  audio.hidden = true;
  const scores = el(chat, "section", null, "peer-scores");
  el(scores, "h3", "Partner focus board");
  el(scores, "p", "Optionally share today’s tracked focus minutes with this partner. Scores are self-reported and clear on disconnect.");
  const shareScore = btn(scores, "Share focus minutes", () => {
    if (channel?.readyState !== "open") return;
    const minutes = focusMinutes();
    if (minutes === null || !Number.isInteger(minutes) || minutes < 0 || minutes > 1440) return;
    channel.send(JSON.stringify({ type: "focus-score", minutes }));
    ownScore = minutes;
    paintScores();
  }, Trophy);
  const clearScore = btn(scores, "Stop sharing score", () => {
    if (channel?.readyState !== "open" || ownScore === null) return;
    channel.send(JSON.stringify({ type: "focus-score-clear" }));
    ownScore = null;
    paintScores();
  });
  const scoreList = el(scores, "ol", null, "peer-score-list");
  let ownScore = null, partnerScore = null;
  function paintScores() {
    shareScore.disabled = focusMinutes() === null;
    clearScore.hidden = ownScore === null;
    scoreList.replaceChildren();
    const rows = [["You", ownScore], ["Partner", partnerScore]]
      .filter(([, minutes]) => minutes !== null)
      .sort((a, b) => b[1] - a[1]);
    for (const [name, minutes] of rows) {
      const row = el(scoreList, "li", name + " · " + minutes + " min");
      if (minutes >= 15) el(row, "small", " · 15-minute milestone");
    }
    if (!rows.length) el(scoreList, "li", "No scores shared yet.");
  }
  const messages = el(chat, "div", null, "peer-messages");
  messages.setAttribute("role", "log");
  messages.ariaLabel = "Partner messages";
  const form = el(chat, "form", null, "row");
  const text = el(form, "input");
  text.ariaLabel = "Message to study partner";
  text.placeholder = "Write a message";
  text.maxLength = 500;
  text.required = true;
  const send = el(form, "button", "Send", "primary");
  send.type = "submit";
  let pc,
    channel,
    role,
    generation = 0,
    microphone;
  function stopVoice() {
    if (microphone) for (const track of microphone.getTracks()) track.stop();
    microphone = null;
    const sender = pc?.getSenders().find(item => item.track?.kind === "audio");
    if (sender) sender.replaceTrack(null).catch(() => {});
    voiceOn.hidden = false; voiceOff.hidden = true;
    voiceStatus.textContent = "Microphone off";
  }
  async function startVoice() {
    if (!pc || channel?.readyState !== "open") return;
    if (!navigator.mediaDevices?.getUserMedia) {
      voiceStatus.textContent = "Microphone access is unavailable in this environment.";
      return;
    }
    const current = pc, token = generation;
    voiceOn.disabled = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (current !== pc || token !== generation) { stream.getTracks().forEach(track => track.stop()); return; }
      const transceiver = pc.getTransceivers().find(item => item.receiver.track.kind === "audio");
      if (!transceiver) { stream.getTracks().forEach(track => track.stop()); throw Error("Voice is not available in this connection."); }
      try { await transceiver.sender.replaceTrack(stream.getAudioTracks()[0]); }
      catch (error) { stream.getTracks().forEach(track => track.stop()); throw error; }
      if (current !== pc || token !== generation) { stream.getTracks().forEach(track => track.stop()); return; }
      microphone = stream;
      voiceOn.hidden = true; voiceOff.hidden = false;
      voiceStatus.textContent = "Microphone on · sharing with your partner";
      stream.getAudioTracks()[0].onended = () => stopVoice();
    } catch (error) { if (current === pc && token === generation) voiceStatus.textContent = "Microphone unavailable: " + error.message; }
    finally { voiceOn.disabled = false; }
  }
  function append(who, message) {
    const entry = el(
      messages,
      "div",
      null,
      who === "You" ? "peer-mine" : "peer-theirs",
    );
    el(entry, "small", who);
    el(entry, "p", message);
    while (messages.children.length > 80) messages.firstChild.remove();
    messages.scrollTop = messages.scrollHeight;
  }
  function initial() {
    exchange.hidden = chat.hidden = stop.hidden = true;
    buttons.hidden = false;
    create.disabled = join.disabled = false;
    output.value = remote.value = text.value = "";
    messages.replaceChildren();
    ownScore = partnerScore = null;
    paintScores();
  }
  initial();
  function end(message = "Disconnected. Messages were cleared.") {
    generation++;
    stopVoice();
    audio.pause(); audio.srcObject = null; audio.hidden = true;
    if (channel) {
      channel.onclose = null;
      channel.close();
    }
    if (pc) {
      pc.onconnectionstatechange = null;
      pc.close();
    }
    channel = pc = null;
    role = "";
    initial();
    status.textContent = message;
  }
  function wire(data) {
    if (data.label !== "orbit-study") {
      data.close();
      return;
    }
    channel = data;
    channel.onopen = () => {
      status.textContent = "Connected to one partner";
      exchange.hidden = true;
      chat.hidden = false;
      paintScores();
    };
    channel.onmessage = ({ data: raw }) => {
      if (typeof raw !== "string" || raw.length > 2000) return;
      try {
        const packet = JSON.parse(raw);
        if (packet.type === "focus-score" && Number.isInteger(packet.minutes) &&
            packet.minutes >= 0 && packet.minutes <= 1440) {
          partnerScore = packet.minutes;
          paintScores();
          return;
        }
        if (packet.type === "focus-score-clear") {
          partnerScore = null;
          paintScores();
          return;
        }
        if (
          packet.type === "message" &&
          typeof packet.text === "string" &&
          packet.text.trim() &&
          packet.text.length <= 500
        )
          append("Partner", packet.text);
      } catch {
        /* Ignore malformed messages. */
      }
    };
    channel.onclose = () => end("Partner disconnected. Messages were cleared.");
  }
  function newPeer() {
    const next = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    next.ondatachannel = ({ channel: data }) => wire(data);
    next.ontrack = (event) => {
      if (next !== pc || event.track.kind !== "audio") return;
      audio.srcObject = event.streams[0] || new MediaStream([event.track]);
      audio.hidden = false;
      audio.play().catch(() => { voiceStatus.textContent = "Press play to hear your partner."; });
    };
    next.onconnectionstatechange = () => {
      if (next !== pc) return;
      if (next.connectionState === "failed")
        end("Could not connect. Try again or check network restrictions.");
      if (next.connectionState === "disconnected")
        status.textContent = "Connection interrupted. Waiting for recovery…";
    };
    return next;
  }
  async function gather() {
    const current = pc;
    if (current.iceGatheringState !== "complete")
      await new Promise((resolve) => {
        const timer = setTimeout(done, 8000);
        function done() {
          clearTimeout(timer);
          current.removeEventListener("icegatheringstatechange", check);
          resolve();
        }
        function check() {
          if (current.iceGatheringState === "complete") done();
        }
        current.addEventListener("icegatheringstatechange", check);
      });
    if (current !== pc || !current.localDescription)
      throw Error("Connection cancelled.");
    return btoa(
      JSON.stringify({
        type: current.localDescription.type,
        sdp: current.localDescription.sdp,
      }),
    );
  }
  function decode(value, expected) {
    if (!value || value.length > 30000 || !/^[A-Za-z0-9+/=\s]+$/.test(value))
      throw Error("Paste a valid connection code.");
    try {
      const data = JSON.parse(atob(value.replace(/\s/g, "")));
      if (
        data.type !== expected ||
        typeof data.sdp !== "string" ||
        data.sdp.length > 22000 ||
        !data.sdp.startsWith("v=0")
      )
        throw Error();
      return { type: data.type, sdp: data.sdp };
    } catch {
      throw Error("This is not a valid " + expected + " code.");
    }
  }
  async function begin(which) {
    if (!window.RTCPeerConnection)
      throw Error("This browser does not support partner connections.");
    role = which;
    pc = newPeer();
    stop.hidden = false;
    buttons.hidden = true;
    create.disabled = join.disabled = true;
    exchange.hidden = false;
    outputLabel.hidden = copy.hidden = true;
    remoteLabel.hidden = apply.hidden = which === "offer";
    directions.textContent =
      which === "offer"
        ? "Creating your invite…"
        : "Paste your partner’s invite, then create your reply.";
    const token = ++generation;
    if (which === "answer") return;
    try {
      pc.addTransceiver("audio", { direction: "sendrecv" });
      wire(pc.createDataChannel("orbit-study", { ordered: true }));
      await pc.setLocalDescription(await pc.createOffer());
      const code = await gather();
      if (token !== generation) return;
      output.value = code;
      outputLabel.hidden = copy.hidden = false;
      remoteLabel.hidden = apply.hidden = false;
      directions.textContent =
        "Send your invite to your partner. Paste their reply below to connect.";
    } catch (error) {
      if (token === generation)
        end("Could not create an invite. " + error.message);
    }
  }
  async function connect() {
    const token = generation;
    apply.disabled = true;
    try {
      const description = decode(
        remote.value.trim(),
        role === "offer" ? "answer" : "offer",
      );
      await pc.setRemoteDescription(description);
      if (role === "answer") {
        await pc.setLocalDescription(await pc.createAnswer());
        const code = await gather();
        if (token !== generation) return;
        output.value = code;
        outputLabel.hidden = copy.hidden = false;
        directions.textContent =
          "Send your reply to your partner. Keep this window open while they connect.";
        remoteLabel.hidden = apply.hidden = true;
      } else {
        directions.textContent = "Connecting…";
        remoteLabel.hidden = apply.hidden = true;
      }
    } catch (error) {
      if (token === generation) status.textContent = error.message;
    } finally {
      apply.disabled = false;
    }
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    const message = text.value.trim();
    if (!message || !channel || channel.readyState !== "open") return;
    channel.send(JSON.stringify({ type: "message", text: message }));
    append("You", message);
    text.value = "";
  };
  signal.addEventListener("abort", () => end(), { once: true });
}
