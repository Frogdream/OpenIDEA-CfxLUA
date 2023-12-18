import { Router, Request, Response } from "express";
import Redis from "ioredis";
import { players } from "./mongo.js";
import { getEnvOr, javaHash } from "./utils.js";
import axios from "axios";




export let easydonate_router = Router();
easydonate_router.get("/payment", (req, res) => {
    let nickname = req.query["nickname"];
    let promo = req.query["promo"];
    if (nickname == null) {
        res.redirect("/failed");
        return;
    }
    let dbPlayer = players.findOne({$or: [{nickName: nickname}, {uuid: javaHash("OfflinePlayer:"+nickname)}]});
    if (dbPlayer != null) {
        res.redirect("/failed")
    }
    axios.get("https://easydonate.ru/api/v3/shop/payment/create", {
        headers: {
            "Shop-key": ""
        },
        params: {
            customer: nickname,
            server_id: 34207,
            products: "{\"277686\":1}",
            email: req.session,
            success_url: getEnvOr("BASE_URL", "0.0.0.0") + "/discord",
            promo: promo
        }
    })
    

})
