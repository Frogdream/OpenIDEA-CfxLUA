import axios from "axios";
import { Request, Response, NextFunction, Router } from "express"
import { nanoid } from "nanoid";
import url from "url"
import { players } from "./mongo.js";
import { getEnvOr } from "./utils.js";

let oauth2Routes = ["login", "callback", "failed"]
const REDIRECT_URI = getEnvOr("REDIRECT_URI", "http://127.0.0.1:8000/callback")
const prefix = getEnvOr("PREFIX", "")


export function oauth2(router: Router) {
    router.use((req: Request, res: Response, next: NextFunction) => {
        console.log(`${req.method} - ${req.ip} ${req.path} ${JSON.stringify(req.query)} ${JSON.stringify(req.query)}}`)
        if (req.session.oauth2 != undefined || oauth2Routes.includes(req.path.split("/").at(-1)!) || req.path.includes("skins") || req.path.includes("getUserHead")) {
            next();
        }
        else if (req.query.nobrowser == "yes") {
            res.json({ result: "not authentificated" })
        } else {
            res.redirect(`../login?redirect=${req.path}`)
        }
    })


    router.get("/login", (req: Request, res: Response) => {
        req.session.state = nanoid()
        req.session.redirect = req.query.redirect != undefined ? req.query.redirect as string : "/"
        // TODO: remove hardcoded uri

        if (req.query.force == "true") {
            res.redirect(`https://discord.com/api/oauth2/authorize?client_id=1001145803227811893&redirect_uri=${REDIRECT_URI}&response_type=code&scope=guilds.join%20identify%20email&state=${req.session.state}`)

        } else {
            res.redirect(`https://discord.com/api/oauth2/authorize?client_id=1001145803227811893&redirect_uri=${REDIRECT_URI}&response_type=code&scope=guilds.join%20identify%20email&state=${req.session.state}&prompt=none`)
        }
    })

    router.get("/callback", (req: Request, res: Response) => {
        let state = req.query.state
        let code: string = req.query.code as string
        if (state == undefined || code == undefined || state != req.session.state) {
            res.redirect("/")
            return
        }
        let data = {
            client_id: getEnvOr("CLIENT_ID", ""),
            client_secret: getEnvOr("CLIENT_SECRET", ""),
            grant_type: 'authorization_code',
            code: code,
            redirect_uri: REDIRECT_URI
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
                res.redirect(req.session.redirect != undefined ? req.session.redirect : "/")
                updateEmail(r1.data.email, r1.data.id).then(console.log)

            })
        })

    })
}


async function updateEmail(email: string, id: string): Promise<string> {
    let data = await players.findOne({ discordID: id })
    if (data == null ) return "User is unknown " + id + " to " + email 
    if (email == null) return "email is null"
    if (data.email == email) return "Email is already set for" + id + " to " + email
    await players.updateOne({ discordID: id }, { $set: { email: email } })
    return `Email updated for user ${id} to ${email}`


}
