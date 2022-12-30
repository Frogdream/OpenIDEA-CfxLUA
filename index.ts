import express, { Express, NextFunction, Request, Response, Router } from 'express';
import connectRedis from 'connect-redis';
import session from 'express-session';
import {createClient} from 'redis';
import { init, players } from './mongo.js';
import { oauth2 } from './oauth2.js';
import { getEnvOr } from './utils.js';
import Redis from 'ioredis';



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
      discordID: string,
      nick: string // auth only
    }
}


app.use(express.json())
app.use(express.urlencoded({ extended: true }))



const RedisStore = connectRedis(session);

const redisClient = new Redis()
console.log("Connected to Redis")
app.use(
    session({
        store: new RedisStore({ host: '127.0.0.1', port: 6379, client: redisClient}),
        resave: false,
        saveUninitialized: false,
        secret: getEnvOr("SESSION_SECRET", "ggwpc"),
        cookie: {
            path: "/",
            maxAge: 60480000000,
            httpOnly: true,
        },
    })
);



app.set('view engine', 'ejs');
app.use(express.static("static"))








let router = Router()
oauth2(router)

router.get("/info", async (req: Request, res: Response) => {
    let info = await players.findOne({discordID: req.session.discordID})
    res.json({id: req.session.discordID, user: info})
})

interface RedisData {
    nick: string,
    ip: string
}
async function getDataFromRedis(id: string, delet: boolean): Promise<RedisData | undefined> {
    let data: string | null;
    if (!delet) {
        data = await redisClient.get("id:" + id)
    } else {
        data = await redisClient.getdel("id:" + id)
    }
    console.log(data)
    if (data == undefined) {
        return
    }
    let parsed = JSON.parse(data)
    return parsed
}
router.get("/auth/:id",async (req: Request, res: Response) => {
    let id = req.params.id;
    console.log(`id:${id}`)
    let parsed = await getDataFromRedis(id, false)
    if (parsed == undefined) {
        res.redirect("../failed")        
        return
    }
    req.session.nick = parsed.nick
    res.render("auth", {
        nick: parsed.nick,
        ip: parsed.ip,
        id: req.params.id
    })
})
router.get("/confirm/:id", async (req: Request, res: Response) => {
    let user = await players.findOne({discordID: req.session.discordID})
    let data = await getDataFromRedis(req.params.id, true)
    if (data == undefined || user == undefined || data.nick != user.nickName) {
        res.redirect("../failed")
        return
    }
    await redisClient.publish("auth", user.nickName)
    res.render("success", {nick: user.nickName})
})

router.get("/failed", (req: Request, res: Response) => {
    res.render("failed", {nick: req.session.nick ?? "Steve"})
})
router.get("/discord", async (req: Request, res: Response) => {
    res.redirect("https://discord.gg/gTkUmuBSmD")
})

router.get("/dump", async (req: Request, res: Response) => {
    res.send(req.session)
})




app.use(prefix, router)

app.use("*", (err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err.name == "NotFoundError") {
        next()
    }
})





init().then(console.log)
app.listen(port, () => {
    console.log(`⚡️[server]: Server is running at http://localhost:${port}`);
});
