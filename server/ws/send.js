export const send = (ws, msg) => ws.readyState === 1 && ws.send(JSON.stringify(msg));
export const sendError = (ws, msg) => send(ws, { t: 'error', msg });
