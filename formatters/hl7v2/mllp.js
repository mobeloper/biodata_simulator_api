import net from "node:net";
import { MLLP, mllpFrame } from "./er7.js";
import { buildAck } from "./messages.js";

/** Split a byte stream into MLLP-framed messages. Returns { messages, rest }. */
export function unframe(buffer) {
  const messages = [];
  let buf = buffer;
  for (;;) {
    const s = buf.indexOf(MLLP.start);
    if (s === -1) return { messages, rest: Buffer.alloc(0) };
    const e = buf.indexOf(Buffer.from([MLLP.end, MLLP.cr]), s + 1);
    if (e === -1) return { messages, rest: buf.subarray(s) };
    messages.push(buf.subarray(s + 1, e).toString("utf8"));
    buf = buf.subarray(e + 2);
  }
}

/**
 * MLLP listener that acknowledges every message (AA, or AE if unparseable).
 * Use it as a target for an integration engine / interface under test.
 * onMessage(er7, ack) is called for each received message.
 */
export function createMllpListener({ port = 2575, host = "127.0.0.1", onMessage } = {}) {
  const server = net.createServer((socket) => {
    let rest = Buffer.alloc(0);
    socket.on("data", (chunk) => {
      const { messages, rest: r } = unframe(Buffer.concat([rest, chunk]));
      rest = r;
      for (const m of messages) {
        const ack = buildAck(m);
        onMessage?.(m, ack);
        socket.write(mllpFrame(ack));
      }
    });
    socket.on("error", () => {});
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => resolve(server));
  });
}

/** Send one ER7 message over MLLP and resolve with the ACK text. */
export function sendMllp(er7, { host = "127.0.0.1", port = 2575, timeoutMs = 5000 } = {}) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host, port }, () => socket.write(mllpFrame(er7)));
    let rest = Buffer.alloc(0);
    const timer = setTimeout(() => { socket.destroy(); reject(new Error(`no ACK within ${timeoutMs} ms`)); }, timeoutMs);
    socket.on("data", (chunk) => {
      const { messages, rest: r } = unframe(Buffer.concat([rest, chunk]));
      rest = r;
      if (messages.length) { clearTimeout(timer); socket.end(); resolve(messages[0]); }
    });
    socket.on("error", (e) => { clearTimeout(timer); reject(e); });
  });
}
