import { Router, Request, Response } from "express";
import Redis from "ioredis";
import { players } from "./mongo.js";
import { WebhookClient } from "discord.js";

const hook = new WebhookClient({
    url: "https://discord.com/api/webhooks/1211399121274015814/2QJiWYYyiTNehyfdeNLzVMpBrIdsOlNgqeRly5_FYc4n2RUFY3futa8mMeladVDrkOnm"
});

export function configureAuth(router: Router, redisClient: Redis) {
    interface RedisData {
        nick: string;
        ip: string;
    }

    async function getDataFromRedis(id: string, delet: boolean): Promise<RedisData | undefined> {
        let data: string | null;
        if (!delet) {
            data = await redisClient.get("id:" + id);
        } else {
            data = await redisClient.getdel("id:" + id);
        }
        console.log(data);
        if (data === undefined) {
            return;
        }
        let parsed = JSON.parse(data);
        return parsed;
    }

    router.get("/auth/:id", async (req: Request, res: Response) => {
        let id = req.params.id;
        console.log(`id:${id}`);
        let parsed = await getDataFromRedis(id, false);
        if (parsed === undefined) {
            res.redirect("../failed");
            return;
        }
        req.session.nick = parsed.nick;
        res.render("auth", {
            nick: parsed.nick,
            ip: parsed.ip,
            id: req.params.id
        });
    });

    router.get("/confirm/:id", async (req: Request, res: Response) => {
        let user = await players.findOne({ discordID: req.session.discordID });
        let data = await getDataFromRedis(req.params.id, true);
        if (data === undefined || user === undefined || data.nick !== user.nickName) {
            let content = `Ошибка авторизации ники: ${data?.nick}, ${user?.nickName} (<@${req.session.discordID}>)`;
            if (data?.nick !== undefined && user?.nickName !== undefined) {
                content += `\n<@&999735598334083113> <@&1060996391972900964>`;
            }
            await hook.send({
                content: content
            });
            res.redirect("../failed");
            return;
        }
        await redisClient.publish("auth", user.nickName);
        res.render("successful", { nick: user.nickName });
    });

    router.get("/failed", (req: Request, res: Response) => {
        res.render("failed", { nick: req.session.nick ?? "Steve" });
    });

    router.get("/discord", async (req: Request, res: Response) => {
        res.redirect("https://discord.gg/gTkUmuBSmD");
    });

    router.get("/dump", async (req: Request, res: Response) => {
        res.send(req.session);
    });
}
