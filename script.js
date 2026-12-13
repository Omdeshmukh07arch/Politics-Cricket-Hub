
function toggleTheme() {
    document.body.classList.toggle("dark-mode");

    if (document.body.classList.contains("dark-mode")) {
        localStorage.setItem("theme", "dark");
    } else {
        localStorage.setItem("theme", "light");
    }
}

// Save selected theme
window.onload = function () {
    const savedTheme = localStorage.getItem("theme");

    if (savedTheme === "dark") {
        document.body.classList.add("dark-mode");
    }
};



async function searchItems() {

    let input = document.getElementById("searchInput").value.trim();
    let category = document.getElementById("searchCategory").value;
    let results = document.getElementById("searchResults");

    if (input.length < 2) {
        results.innerHTML = "";
        return;
    }

    results.textContent = "Searching...";

    try {

        let searchText = input;

        if (category === "politician") {
            searchText = input + " politician";
        } 
        else if (category === "cricketer") {
            searchText = input + " cricketer";
        }

        const url = "https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch="
            + encodeURIComponent(searchText)
            + "&format=json&origin=*&srlimit=8";

        const response = await fetch(url);
        const data = await response.json();

        results.innerHTML = "";

        const articles = data.query.search;

        if (articles.length === 0) {
            results.textContent = "No results found.";
            return;
        }

        articles.forEach(function(article) {

            let button = document.createElement("button");

            button.textContent = article.title;

            button.onclick = function() {
                showProfile(article.title);
            };

            results.appendChild(button);

        });

    } catch (error) {

        results.textContent = "Unable to load results. Please try again.";

    }
}




async function showProfile(title) {

    const results = document.getElementById("searchResults");
    results.textContent = "Loading profile...";

    try {

        const wikiURL = "https://en.wikipedia.org/api/rest_v1/page/summary/"
            + encodeURIComponent(title.replaceAll(" ", "_"));

        const wikiResponse = await fetch(wikiURL);

        if (!wikiResponse.ok) {
            throw new Error("Profile not found");
        }

        const data = await wikiResponse.json();

        const searchURL = "https://www.wikidata.org/w/api.php?action=wbsearchentities&search="
            + encodeURIComponent(title)
            + "&language=en&format=json&origin=*&limit=5";

        const searchResponse = await fetch(searchURL);
        const searchData = await searchResponse.json();

        let detailsHTML = "";

        if (searchData.search && searchData.search.length > 0) {

            const id = searchData.search[0].id;

            const detailURL = "https://www.wikidata.org/wiki/Special:EntityData/"
                + id + ".json";

            const detailResponse = await fetch(detailURL);
            const detailData = await detailResponse.json();

            const entity = detailData.entities[id];
            const claims = entity.claims;
            const entityIds = new Set();

for (let property in claims) {
    if (claims[property] && claims[property].length > 0) {
        const value = claims[property][0].mainsnak.datavalue;

        if (value && value.value && value.value.id) {
            entityIds.add(value.value.id);
        }
    }
}

let labels = {};

if (entityIds.size > 0) {

    const ids = Array.from(entityIds);

    for (let i = 0; i < ids.length; i += 50) {

        const batch = ids.slice(i, i + 50);

        const labelURL = "https://www.wikidata.org/w/api.php?action=wbgetentities&ids="
            + batch.join("|")
            + "&props=labels&languages=en&format=json&origin=*";

        const labelResponse = await fetch(labelURL);
        const labelData = await labelResponse.json();

        for (let entityId of batch) {
            labels[entityId] =
                labelData.entities?.[entityId]?.labels?.en?.value || entityId;
        }
    }
}

            
const fields = [
    ["Date of Birth", "P569"],
    ["Nationality / Country", "P27"],
    ["Occupation", "P106"],
    ["Political Party", "P102"],
    ["Position Held", "P39"],
    ["Constituency", "P768"],
    ["Education", "P69"],
    ["Sport", "P641"],
    ["Batting Style", "P423"],
    ["Bowling Style", "P423"],
    ["Member of Sports Team", "P54"],
    ["Awards", "P166"]
];


            for (let field of fields) {

                const claim = claims[field[1]];

                if (claim && claim.length > 0) {

                    const value = claim[0].mainsnak.datavalue;

                    if (value && value.value) {

                        let displayValue = "";

                        if (value.value.time) {
                            displayValue = value.value.time.split("T")[0];
                        } else if (value.value.id) {
                            displayValue = labels[value.value.id] || value.value.id;
                        }else if (typeof value.value === "string") {
                            displayValue = value.value;
                        }

                        if (displayValue) {
                            detailsHTML += `
                                <div class="profile-detail">
                                    <strong>${field[0]}</strong>
                                    <p>${displayValue}</p>
                                </div>
                            `;
                        }
                    }
                }
            }
        }

        results.innerHTML = "";

        const profile = document.createElement("div");
        profile.className = "profile-card";

        const header = document.createElement("div");
        header.className = "profile-header";

        if (data.thumbnail) {

            const img = document.createElement("img");
            img.src = data.thumbnail.source;
            img.alt = data.title;
            header.appendChild(img);

        }

        const headingInfo = document.createElement("div");

        const heading = document.createElement("h2");
        heading.textContent = data.title;

        const description = document.createElement("p");
        description.textContent = data.description || "Profile information";

        headingInfo.appendChild(heading);
        headingInfo.appendChild(description);
        header.appendChild(headingInfo);

        profile.appendChild(header);

        const bioSection = document.createElement("div");
        bioSection.className = "profile-section";

        bioSection.innerHTML = "<h3>Biography</h3>";

        const biography = document.createElement("p");
        biography.className = "profile-bio";
        biography.textContent = data.extract || "No biography available.";

        bioSection.appendChild(biography);
        profile.appendChild(bioSection);

        const infoSection = document.createElement("div");
        infoSection.className = "profile-section";

        infoSection.innerHTML = "<h3>Additional Information</h3>";

        const details = document.createElement("div");
        details.className = "profile-details";
        details.innerHTML = detailsHTML || "<p>Additional details not available.</p>";

        infoSection.appendChild(details);
        profile.appendChild(infoSection);

        const link = document.createElement("a");
        link.href = data.content_urls.desktop.page;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "profile-link";
        link.textContent = "Read Full Information →";

        profile.appendChild(link);

        const source = document.createElement("p");
        source.textContent = "Sources: Wikipedia and Wikidata";
        profile.appendChild(source);

        results.appendChild(profile);

    } catch (error) {

    console.error("Profile Error:", error);
    results.textContent = "Unable to load profile. Please try again.";

}
}




function toggleFavourite(name) {

    let favourites = JSON.parse(
        localStorage.getItem("favourites")
    ) || [];

    if (favourites.includes(name)) {

        favourites = favourites.filter(function(item) {
            return item !== name;
        });

        alert(name + " removed from favourites!");

    } else {

        favourites.push(name);

        alert(name + " added to favourites!");

    }

    localStorage.setItem(
        "favourites",
        JSON.stringify(favourites)
    );

}

async function searchCricketAPI() {
    const query = document.getElementById("searchInput").value.trim();
    const results = document.getElementById("searchResults");

    if (!query) {
        results.innerHTML = "Please enter a cricketer name.";
        return;
    }

    results.innerHTML = "Searching cricket database...";

    try {
        const response = await fetch(
            `/api/cricket/search?q=${encodeURIComponent(query)}`
        );

        const data = await response.json();

        if (!response.ok) {
            results.innerHTML = data.error || "Cricket search failed.";
            return;
        }

        const pre = document.createElement("pre");
        pre.textContent = JSON.stringify(data, null, 2);
        results.replaceChildren(pre);

    } catch (error) {
        results.innerHTML = "Unable to connect to the server.";
    }
}
