import express, { Express, Request, Response, Router } from 'express';
import dotenv from 'dotenv';
import connectRedis from 'connect-redis';
import session from 'express-session';
import {createClient} from 'redis';
import * as nanoid from 'nanoid';
import cookieParser from "cookie-parser";
import { init, players } from './mongo.js';
import { oauth2 } from './oauth2.js';

dotenv.config();

const app: Express = express();
const port = process.env.PORT


const prefix = process.env.PREFIX != undefined ? process.env.PREFIX : "/"

interface OAuth2Session {
    access_token: string,
    refresh_token: string,
    expiresAt: number,
}

declare module 'express-session' {
    interface SessionData {
      state: string,
      oauth2: OAuth2Session,
      redirect: string,
      discordID: string
    }
}


app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())



const RedisStore = connectRedis(session);

const redisClient = createClient({

    url: "redis://127.0.0.1:6379",
    legacyMode: true
    
});
redisClient.connect()
console.log("Connected to Redis")
app.use(
    session({
        secret: 'lnm9HP4MMx93pDXvbrHlVNv5ITD4n6',
        store: new RedisStore({ host: '127.0.0.1', port: 6379, client: redisClient}),
        resave: false,
        saveUninitialized: false
    })
);



let router = Router()
oauth2(router)

router.get(prefix, async (req: Request, res: Response) => {
    let info = await players.findOne({discordID: req.session.discordID})
    res.json({id: req.session.discordID, user: info})
})


app.use(prefix, router)





init().then(console.log)
app.listen(port, "0.0.0.0", () => {
    console.log(`⚡️[server]: Server is running at http://localhost:${port}`);
});