var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import express, { Router } from 'express';
import dotenv from 'dotenv';
import connectRedis from 'connect-redis';
import session from 'express-session';
import { createClient } from 'redis';
import cookieParser from "cookie-parser";
import { init, players } from './mongo.js';
import { oauth2 } from './oauth2.js';
dotenv.config();
const app = express();
const port = process.env.PORT;
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
const RedisStore = connectRedis(session);
const redisClient = createClient({
    url: "redis://127.0.0.1:6379",
    legacyMode: true
});
redisClient.connect();
console.log("Connected to Redis");
app.use(session({
    secret: 'lnm9HP4MMx93pDXvbrHlVNv5ITD4n6',
    store: new RedisStore({ host: '127.0.0.1', port: 6379, client: redisClient }),
    resave: false,
    saveUninitialized: false
}));
let router = Router();
oauth2(router);
router.get("/", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    let info = yield players.findOne({ discordID: req.session.discordID });
    res.json({ id: req.session.discordID, user: info });
}));
app.use("", router);
init().then(console.log);
app.listen(port, () => {
    console.log(`⚡️[server]: Server is running at https://localhost:${port}`);
});
