import { Router, Request, Response } from "express";
import Redis from "ioredis";
import { players, rpUsers, resourcePacks } from "./mongo.js"
import codes from "./codes.js"
import fs from "fs"
import Crypto from 'crypto-js';
import path from "path"

export function rps(router: Router, redis: Redis) {
    function write(data: any, file: any) {
        fs.appendFile(file, data, (e: any) => {
            if (e) {
                fs.writeFile(file, data, (err: any) => {
                    if (err) console.log(err)
                })
            }
        });
    }
    
    router.get("/rp", async(req: any, res: any) => {
        let user: any = await players.findOne({ discordId: req.session.discordID })
        if (user.banned) return res.redirect("/packs/error?errno=1")
        
        let rpUser = await rpUsers.findOne({ _id: user.discordID })
        return res.send(JSON.stringify({a: rpUser, b: user, c: req.session}))
        if (!rpUser || rpUser == undefined) {
            rpUsers.insertOne({ _id: user.discordId, count: 1, banned: false})
            return resourcePacks.count({}, (err: any, num: any) => {
                resourcePacks.insertOne({
                    _id: codes[num].toString(),
                    userId: user.discordID,
                    size: null,
                    downloadedSize: 0,
                    signPlaced: false
                })
                return res.redirect("/packs/upload?code="+codes[num])
            })
        } else {
            if (rpUser == undefined) return res.send("Каким образом это произошло???\nСообщите INotSleep если вы получили эту ошибку.\nCODE: BRUH")
            if (rpUser?.banned) return res.redirect("/packs/error?errno=1")
            if (rpUser?.count >9) return res.redirect("/packs/error?errno=2")
            rpUsers.updateOne(rpUser ?? {}, { _id: user.discordID, count: rpUser?.count+1, banned: rpUser?.banned})
            resourcePacks.count({}, (err: any, num: any) => {
                res.redirect("/packs/upload?code="+codes[num])
                resourcePacks.insertOne({
                    _id: codes[num].toString(),
                    userId: user.discordID,
                    size: null,
                    downloadedSize: 0,
                    signPlaced: false
                })
            })
        }
    })
    
    router.post("/sendPackChunk", async(req: any, res: any) => {
        let pack: any = await resourcePacks.findOne({ _id: req.body.code.toString() })
        
        if (!pack || pack.downloadedSize == pack.size) return res.sendStatus(404)
        return res.send(JSON.stringify({pack: pack, session: req.session}))
        if (req.session.discordID != pack.userId) return res.sendStatus(401)
        
        let chunk: any = req.body.chunk
        if(Crypto.MD5(chunk).toString() != req.body.hash) {
            resourcePacks.deleteOne(pack)
            return res.send(JSON.stringify({"message": "corrupted"}))
        }
    
        let buffer: any = Buffer.of(...JSON.parse(chunk))
    
        write(buffer, "./packs/zip/"+req.body.code+".zip")
        pack.downloadedSize+=buffer.length
    
        if (pack.size == pack.downloadedSize) return res.send(JSON.stringify({"message": "done"}))
        res.send(JSON.stringify({"message": "next"}))
    })
    
    router.get("/getPack/:code", async(req: any, res: any) => {
        let pack = await resourcePacks.findOne({ _id: req.params.code.toString() })
        if (!pack || pack.downloadedSize != pack.size) res.sendStatus(404)
        res.sendFile("./packs/zip/"+req.params.code+".zip")
    })
    
    router.get("/getPackData/:code", async(req: any, res: any) => {
        let pack = await resourcePacks.findOne({ _id: req.params.code.toString() })
        
        if (!pack) return res.sendStatus(404)
        res.send({ finished: pack.downloadedSize == pack.size, user: pack.userId, size: pack.size })
    })
    
    router.get('/packs/*', function (req: any, res: any) {
        req.path.includes(".") ? res.sendFile(path.join("/frogdream-api", req.path)) : res.sendFile(path.join("/frogdream-api", "packs", "index.html"))
    });
    
    redis.subscribe("resourcepacks")
    
    redis.on("message", async(channel, message) => {
        if (channel !== "resourcepacks") return
        let pack = await resourcePacks.findOne({ _id: message.message.toString() })
        
        if (!pack || !pack.signPlaced) return
        
        fs.unlink("/frogdream-api/packs/zip/"+message.message.code+".zip", () => {})
    })
}
