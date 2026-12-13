
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Website files serve karna
app.use(express.static(__dirname));

// Cricket API search
app.get("/api/cricket/search", async (req, res) => {
    try {
        const query = req.query.q;

        if (!process.env.CRICKET_API_KEY) {
            return res.status(503).json({
                error: "Cricket API key is not configured yet."
            });
        }

        const response = await fetch(
            `https://api.cricketdatabase.com/v1/search?q=${encodeURIComponent(query)}`,
            {
                headers: {
                    "Authorization": `Bearer ${process.env.CRICKET_API_KEY}`
                }
            }
        );

        const data = await response.json();
        res.status(response.status).json(data);

    } catch (error) {
        res.status(500).json({
            error: "Cricket search failed."
        });
    }
});

// Cricket player details and statistics
app.get("/api/cricket/players/:slug", async (req, res) => {
    try {
        if (!process.env.CRICKET_API_KEY) {
            return res.status(503).json({
                error: "Cricket API key is not configured yet."
            });
        }

        const slug = encodeURIComponent(req.params.slug);

        const headers = {
            "Authorization": `Bearer ${process.env.CRICKET_API_KEY}`
        };

        const [playerResponse, statsResponse] = await Promise.all([
            fetch(`https://api.cricketdatabase.com/v1/players/${slug}`, { headers }),
            fetch(`https://api.cricketdatabase.com/v1/players/${slug}/stats`, { headers })
        ]);

        const player = await playerResponse.json();
        const stats = await statsResponse.json();

        res.status(
            !playerResponse.ok ? playerResponse.status :
            !statsResponse.ok ? statsResponse.status : 200
        ).json({ player, stats });

    } catch (error) {
        res.status(500).json({
            error: "Could not fetch player information."
        });
    }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});