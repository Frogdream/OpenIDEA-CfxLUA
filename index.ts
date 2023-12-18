import express, { Express, NextFunction, Request, Response, Router } from 'express';
import connectRedis from 'connect-redis';
import session from 'express-session';
import {createClient} from 'redis';
import { init, players } from './mongo.js';
import { oauth2 } from './oauth2.js';
import { getEnvOr } from './utils.js';
import Redis from 'ioredis';
import { configureAuth } from './auth.js';
import { rps } from './rps.js';
import path from "path"
import {lRouter} from "./launcher.js";
import {easydonate_router} from "./easydonate.js";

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
      email: string,
      nick: string // auth only
    }
}


app.use(express.json())
app.use(express.urlencoded({ extended: true }))



const RedisStore = connectRedis(session);

const redisClient = new Redis()
const redisSubscriber = new Redis()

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







app.use("/launcher", lRouter)
let router = Router()
oauth2(router)

router.get("/info", async (req: Request, res: Response) => {
    let info = await players.findOne({discordID: req.session.discordID})
    res.json({id: req.session.discordID, user: info})
})

configureAuth(router, redisClient)

rps(router, redisSubscriber)
router.use(easydonate_router);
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
	} finally {
		await mysqlDB.end();
	}
}
import mysql from "mysql2/promise"
app.get("/getTextureURL/:player", async(req, res) => {
    let skin = await getHeadURLByName(await getSelectedSkin(req.params.player.replace(".png", "")))
    res.send(skin)
})

import * as canvas from "canvas"

async function generateHeadFromTexture(texture: any, mul: any) {
    function _resize(img: any, scale: any ){
        var w: any = img.width;
        var h: any = img.height;
        var c: any = canvas.createCanvas(w, h);
        var ctx: any = c.getContext("2d");
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage( img, 0, 0 );
        var inputImg: any = ctx.getImageData(0,0,w,h);
        var data: any = inputImg.data;
        c.width = w * scale;
        c.height = h * scale;
        for ( var i: any = 0; i < data.length; i+=4 ){
            ctx.fillStyle = `rgba(${data[i+0]},${data[i+1]},${data[i+2]},${data[i+3]})`;
            var index: any = i/4;
            var x: any = index % w;
            var y: any = ~~( index / w );
            ctx.fillRect( x*scale, y*scale, scale, scale );
        }
    
        return c.toBuffer();
    };

    return await canvas.loadImage(texture).then(async (image: any) => {
        return await canvas.loadImage(_resize(image, 16)).then((img: any) => {
            let cnv: any = canvas.createCanvas((256-64-16)*mul, (256-64-16)*mul)
            let ctx: any = cnv.getContext("2d")
            ctx.imageSmoothingEnabled = false;
            let width: any = 0//cnv.width/2
            let height: any = 0//cnv.height/2
    
            width-=40
            height+=17
            // left 56*16, 8*16, 8*16, 8*16
			// right 40*16, 8*16, 8*16, 8*16
			// front 32*16, 8*16, 8*16, 8*16
			// back 48*16, 8*16, 8*16, 8*16

            //left overlay
            ctx.setTransform(1, -0.5, 0, 1, (width+3)*mul, (height+3-1.5+.1)*mul)
            ctx.scale(-1, 1)
            ctx.drawImage(img, 56*16, 8*16, 8*16, 8*16, (-128+3)*mul, (128-11-64)*mul, (64+8)*mul, (64*1.2+8)*mul)
            
            //bottom overlay
            ctx.setTransform(1, -0.5, 1, 0.5, (width-8)*mul, (height-1.75-1.5+.1)*mul)
            ctx.scale(1, -1)
            ctx.drawImage(img, 48*16, 0*16, 8*16, 8*16, (0+68+8+8)*mul, (-64-64-64-28)*mul, (64+8)*mul, (64+8)*mul)
            
            //back overlay
            ctx.setTransform(1, 0.5, 0, 1, (width-7)*mul, (height-2-1.5+.1)*mul)
            ctx.scale(-1, 1)
            ctx.drawImage(img, 48*16, 8*16, 8*16, 8*16, (-63-64-64-16)*mul, (0-64-8)*mul, (64+8)*mul, (64*1.2+8)*mul)
            ctx.scale(1, 1)

            //front
            ctx.setTransform(1, 0.5, 0, 1, (width)*mul, (height+.125)*mul)
            ctx.drawImage(img, 0*16, 8*16, 8*16, 8*16, 64*mul, 0, 64*mul, (64*1.2)*mul)

            //top
            ctx.setTransform(1, -0.5, 1, 0.5, width*mul, (height+1.125)*mul)
            ctx.drawImage(img, 8*16, 0*16, 8*16, 8*16, 1*mul, 63*mul, 64*mul, 64*mul)
            ctx.rotate(0)
            //right
            ctx.setTransform(1, -0.5, 0, 1, width*mul, (height+.125)*mul)
            ctx.drawImage(img, 8*16, 8*16, 8*16, 8*16, 128*mul, 128*mul, 64*mul, (64*1.2)*mul)
    
            //front overlay
            ctx.setTransform(1, 0.5, 0, 1, (width-7)*mul, (height-2-1.5+.1)*mul)
            ctx.drawImage(img, 32*16, 8*16, 8*16, 8*16, 63*mul, 0, (64+8)*mul, (64*1.2+8)*mul)
            
            //top overlay
            ctx.setTransform(1, -0.5, 1, 0.5, (width-8)*mul, (height-2.5-1.5+.1)*mul)
            ctx.drawImage(img, 40*16, 0*16, 8*16, 8*16, 0, 64*mul, (64+8)*mul, (64+8)*mul)

            //right overlay
            ctx.setTransform(1, -0.5, 0, 1, (width+3)*mul, (height+3-1.5+.1)*mul)
            ctx.drawImage(img, 40*16, 8*16, 8*16, 8*16, (128-3)*mul, (128-3)*mul, (64+8)*mul, (64*1.2+8)*mul)
            
            return cnv.toBuffer()
        })
    })
}
app.get("/getUserHead/:player", async(req: any, res: any) => {
  let skin = await generateHeadFromTexture(await getHeadURLByName(await getSelectedSkin(req.params.player.split(".")[0])), 4)
  res.send(skin)
})


