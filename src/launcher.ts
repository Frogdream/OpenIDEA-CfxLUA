import fs, {Dirent} from "fs";
import express, {Router} from "express";
let files: string[] = []
let entries: Dirent[] = fs.readdirSync("launcher", {withFileTypes: true})

process.chdir("launcher")
function recFiles(l: Dirent[], fpath: string): string[] {
    let files: string[] = []
    l.forEach((ent) => {
        if (ent.isFile()) files.push(fpath + "/" + ent.name)
        else if (ent.isDirectory()) files = files.concat(recFiles(fs.readdirSync(fpath + "/" + ent.name, {withFileTypes: true}), fpath + "/" + ent.name))
    })
    return files
}
files = recFiles(entries, ".")
process.chdir("..")
console.log(files)
export let lRouter = Router()

lRouter.get("/files", (req, res) => {
    res.json(files)
})

lRouter.use(express.static("launcher"))