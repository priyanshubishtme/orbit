# Study circle release checks

Run from the repository root with dependencies installed and Microsoft Edge available. Use a separate test circle with consenting participants. Never publish an invite, IP address, network log or recording in an issue.

## Reproduce the local checks

| Command | Exercises |
| --- | --- |
| `npm run verify:circle-audio` | Synthetic two-way audio, counters, track state, guest decline, denied permission and signaling loss |
| `npm run verify:circle-mic` | Opt-in use of the physical default microphone between two disposable Edge contexts on this PC |
| `npm run verify:circle-load` | Eight independent circles with eight web clients each, three simultaneous message bursts |
| `node circle-load-test.mjs 2` | Smaller run with two circles after building the site |
| `npm run verify:circle-soak` | Four circles with thirty bursts, four-second gaps and a guest leaving and returning every five bursts in each circle |
| `npm run verify:circle-live` | Two synthetic clients on the published website, checking chat, bidirectional audio packets, hang-up and decline |
| `npm run verify:club` | Single eight-person session using public signaling and synthetic media, including capacity enforcement |

The isolated lab intercepts signaling in Playwright, disables external ICE servers, blocks nonlocal page requests and keeps the browser's real WebRTC connections. Received audio elements are muted for feedback prevention. Tests inspect counters and track state without saving recordings or changing system volume. Physical packet flow can still represent silence.

The load driver runs one browser context per circle. Each contains the host page and seven frames with separate WebRTC peers and shared browser storage. The driver validates 32 unique messages per client per burst, including the sender's echo. It clears rendered messages between bursts to isolate each check. Burst duration is the wall time from starting all submissions to all clients displaying the expected counts, including automation overhead. The memory guard stops adding circles if available host RAM is too low. Reduce the requested count on a busy computer.

Run one browser suite at a time. Before adding a circle the driver waits for 1,250 MiB free. Between soak bursts it waits for 900 MiB. At those checkpoints it aborts below 512 MiB or after 15 seconds without recovery. The report includes time spent waiting and the lowest sampled free memory on the whole machine.

These checks do not measure public signaling capacity, Internet latency, multiple simultaneous audio calls or long-running server reliability. Do not redirect load tests at shared public infrastructure.

## Two-network acceptance check

1. Open [Orbit](https://priyanshubishtme.github.io/orbit/room.html) on a laptop on Wi-Fi and a phone on cellular with Wi-Fi disabled. Use headphones. Confirm the devices do not share a hotspot or VPN exit.
2. Create a private study circle on the laptop and join from the phone. Exchange a chat message each way. Call and answer, allowing the microphones. Check that each person can repeat an unfamiliar phrase spoken by the other.
3. Select **Check audio** on both devices twice, ten seconds apart. Check that sent and received counts advance in both directions. Note packet loss, jitter and route types. A route type alone does not prove the devices use different networks.
4. Mute each end in turn. Check for silence at the other end, unmute and verify speech returns. Hang up. Check that microphone indicators clear in both browsers. Repeat with the phone calling. Decline once and confirm the caller releases the microphone.
5. Interrupt connectivity during a call. Verify audio either recovers or the microphone stops. Rejoin if needed. Repeat on a second network pair including a restrictive NAT. Record browser versions, network categories, elapsed connection time, pass or fail and aggregate counters only.

If either direction fails, keep the cross-network release gate open. Check permissions, playback settings and reachability before changing the transport. Reliable service on restrictive networks requires independently operated relay capacity, short-lived credentials and testing under the intended traffic mix. No private relay secrets belong in client code.
