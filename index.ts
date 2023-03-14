import express, { Express, NextFunction, Request, Response, Router } from 'express';
import connectRedis from 'connect-redis';
import session from 'express-session';
import {createClient} from 'redis';
import { init, players } from './mongo.js';
import { oauth2 } from './oauth2.js';
import { getEnvOr } from './utils.js';
import Redis from 'ioredis';
import { configureAuth } from './auth.js';
import path from "path"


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

configureAuth(router, redisClient)



app.use(prefix, router)






init().then(console.log)
app.listen(port, () => {
    console.log(`⚡️[server]: Server is running at http://localhost:${port}`);
});


app.use("/skins", express.static('./build'));
app.get("/skins", function (req, res) {
  res.sendFile(path.join('./build', 'index.html'));
});

function base64Decode(base64: string): string {
    return Buffer.from(base64, 'base64').toString('utf-8');
}

async function getSelectedSkin(player: string): Promise<any> {	
    let mysqlDB = await mysql.createConnection({
	      host: "localhost",
	      port: 3306,
	      user: "u3_uT3J2raCdp",
	      password: ".Czp=o0byC!+VE6KVbWBQQjQ",
	      database: "s3_skinsrestorer",
		  Promise: Promise
	  })
	
	try {
		let result : any = await mysqlDB.execute(`SELECT * FROM \`Players\` WHERE \`Players\`.\`Nick\`='${player}'`);
		if (!result[0][0]) return player;
		return result[0][0]["Skin"]
	} catch (e) {
		Logger.error(e);
	} finally {
		await mysqlDB.end();
	}
}

async function getHeadURLByName(nick: string): Promise<any> {	
    let mysqlDB = await mysql.createConnection({
	      host: "localhost",
	      port: 3306,
	      user: "u3_uT3J2raCdp",
	      password: ".Czp=o0byC!+VE6KVbWBQQjQ",
	      database: "s3_skinsrestorer",
		  Promise: Promise
	  })
	
	try {
		let result : any = await mysqlDB.execute(`SELECT * FROM \`Skins\` WHERE \`Skins\`.\`Nick\`='${nick}'`);
		if (!result[0][0]) return `https://minotar.net/skin/${nick}`;
		return JSON.parse(base64Decode(result[0][0]["Value"])).textures.SKIN.url
	} catch (e) {
		Logger.error(e);
	} finally {
		await mysqlDB.end();
	}
}
import mysql from "mysql2/promise"
app.get("/getTextureURL/:player", async(req, res) => {
    let skin = await getHeadURLByName(req.params.player.replace(".png", ""))
    res.send(skin)
})
