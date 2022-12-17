import axios from "axios";
import { Express, Request, Response, NextFunction, Router, response } from "express"
import { nanoid } from "nanoid";
import qs from "qs";
import url from "url"
import { getEnvOr } from "./utils.js";

let oauth2Routes = ["login", "callback"]
const REDIRECT_URI = getEnvOr("REDIRECT_URI", "http://127.0.0.1:8000/callback")

export function oauth2(router: Router) {
    router.use((req: Request, res: Response, next: NextFunction) => {
        console.log(`${req.method} - ${req.ip} ${req.path} ${JSON.stringify(req.query)}`)
        if (req.session.oauth2 != undefined || oauth2Routes.includes(req.path.split("/").at(-1)!)) {
            next();
        }
        else {
            res.json({ result: "not authentificated" })
        }
    })


    router.get("/login", (req: Request, res: Response) => {
        req.session.state = nanoid()
        req.session.redirect = req.query.redirect != undefined ? req.query.redirect as string : "/"
        // TODO: remove hardcoded uri
        res.redirect(`https://discord.com/api/oauth2/authorize?client_id=1001145803227811893&redirect_uri=${REDIRECT_URI}&response_type=code&scope=guilds.join%20identify%20email&state=${req.session.state}`)
    })

    router.get("/callback", (req: Request, res: Response) => {
        let state = req.query.state
        let code: string = req.query.code as string
        if (state == undefined || code == undefined || state != req.session.state) {
            res.redirect("/")
            return
        }
        let data = {
            client_id: "1001145803227811893",
            client_secret: "j-wSpVK1ZVOS5ceCduyOd6mV88wNHkYs",
            grant_type: 'authorization_code',
            code: code,
            redirect_uri: 'http://127.0.0.1:8000/callback'
        }

        let d = new url.URLSearchParams(data)
        axios.post("https://discord.com/api/oauth2/token", d.toString(), {
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "Accept-Encoding": "*"
            }
        }).then(response => {
            axios.get("https://discord.com/api/users/@me", {
                headers: {
                    "Authorization": `Bearer ${response.data.access_token}`,
                    "Content-Type": "application/x-www-form-urlencoded",
                    "Accept-Encoding": "*"
                }
            }).then(r1 => {
                req.session.oauth2 = {
                    access_token: response.data.access_token,
                    refresh_token: response.data.refresh_token,
                    expiresAt: Math.round(Date.now() / 1000) + response.data.expires_in,
                }
                req.session.discordID = r1.data.id
                res.redirect("/")
            })
        })

    })
}
