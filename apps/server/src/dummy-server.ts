import express from "express"

const app = express();

app.get("/ping", (req, res) => {
    res.json({
        ok: true,
        timeStamp: Date.now()
    })
})

app.listen(4000, () => {
    console.log("Dummy target running at http://localhost:4000/ping")
})