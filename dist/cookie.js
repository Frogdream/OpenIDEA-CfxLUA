"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveSession = void 0;
const nanoid_1 = require("nanoid");
function saveSession(accessToken, expiresIn, refreshToken) {
    let session = {
        accessToken: accessToken,
        expiresAt: Math.floor(Date.now() / 1000) + expiresIn,
        refreshToken: refreshToken,
        id: (0, nanoid_1.nanoid)()
    };
    sessions.insertOne(session);
    return session.id;
}
exports.saveSession = saveSession;
