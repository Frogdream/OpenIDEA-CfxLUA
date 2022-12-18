import express, { Express, Request, Response, Router } from 'express';
import connectRedis from 'connect-redis';
import session from 'express-session';
import {createClient} from 'redis';
import { init, players } from './mongo.js';
import { oauth2 } from './oauth2.js';
import { getEnvOr } from './utils.js';



const app: Express = express();
const port = process.env.PORT


const prefix = getEnvOr("PREFIX", "")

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



const RedisStore = connectRedis(session);

const redisClient = createClient({

    url: "redis://127.0.0.1:6379",
    legacyMode: true
    
});
redisClient.connect()
console.log("Connected to Redis")
app.use(
    session({
        store: new RedisStore({ host: '127.0.0.1', port: 6379, client: redisClient}),
        resave: false,
        saveUninitialized: false,
        secret: getEnvOr("SESSION_SECRET", ""),
        cookie: {
            path: "/",
            maxAge: 604800000,
            httpOnly: true,
        },
    })
);



let router = Router()
oauth2(router)

router.get("/info", async (req: Request, res: Response) => {
    let info = await players.findOne({discordID: req.session.discordID})
    res.json({id: req.session.discordID, user: info})
})


app.use(prefix, router)





init().then(console.log)
app.listen(port, () => {
    console.log(`⚡️[server]: Server is running at http://localhost:${port}`);
});