// Crea il file script.js in Lab/Repositories/Nome/ oppure Lab/Code_snippets/Nome/.
// Registralo qui: tutte le voci usano lo stesso index.html principale.
const labEntryScripts = [
    "Lab/Repositories/Zenith_Cleaner/sources.js",
    "Lab/Repositories/Zenith_Cleaner/script.js",
    // Test nascosto: rimuovi // dalla riga seguente per mostrarlo di nuovo.
    // "Lab/Code_snippets/Test/script.js"
];

const labRoot = document.getElementById("lab");
labRoot.innerHTML = `
    <div id="lab-overview">
        <h1 id="lab-title">Lab</h1>
        <p class="about-intro">Repositories, scripts, and things I share.</p>
        <section class="lab-category" aria-labelledby="lab-snippets-title">
            <h2 id="lab-snippets-title">Code snippets</h2>
            <div class="lab-grid" id="lab-snippets"></div>
        </section>
        <section class="lab-category" aria-labelledby="lab-repositories-title">
            <h2 id="lab-repositories-title">Repositories</h2>
            <div class="lab-grid" id="lab-repositories"></div>
        </section>
        <p class="lab-copy-status" id="lab-load-status" role="status"></p>
    </div>
    <article id="lab-detail" aria-labelledby="lab-detail-title" hidden>
        <a class="project-back" id="lab-back" href="#lab"><svg class="back-icon" viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8"></path></svg> All Lab entries</a>
        <header class="lab-detail-header">
            <span id="lab-detail-icon"></span>
            <div>
                <h1 id="lab-detail-title" tabindex="-1"></h1>
                <p class="project-role" id="lab-detail-type"></p>
            </div>
        </header>
        <a class="lab-repository-link" id="lab-repository-link" target="_blank" rel="noopener noreferrer" hidden>
            <img class="lab-github-icon" src="Assets/icons/github.svg" width="16" height="16" alt="">
            View on GitHub
        </a>
        <div class="lab-content" id="lab-detail-content"></div>
        <p class="lab-copy-status" id="lab-copy-status" role="status"></p>
    </article>
`;

const labOverview = document.getElementById("lab-overview");
const labDetail = document.getElementById("lab-detail");
const labLoadStatus = document.getElementById("lab-load-status");
let labLoading = true;
let labLoadFailed = false;
let renderedLabId = null;

function renderLabRoute() {
    const route = location.hash.slice(1).split("/");
    if (route[0] !== "lab") return;
    let id = "";
    try { id = decodeURIComponent(route.slice(1).join("/")); } catch { id = "invalid"; }
    const entry = window.Lab.getEntry(id);
    if (id && entry) {
        if (renderedLabId !== id) window.Lab.renderEntry(entry);
        renderedLabId = id;
        labOverview.hidden = true;
        labDetail.hidden = false;
        document.getElementById("lab-detail-title").focus({ preventScroll: true });
    } else {
        const previousId = renderedLabId;
        renderedLabId = null;
        labOverview.hidden = false;
        labDetail.hidden = true;
        labLoadStatus.textContent = id && labLoading ? "Loading..." : id ? "This Lab entry could not be found." :
            labLoadFailed ? "Some Lab entries could not be loaded. Please reload the page." : "";
        if (!id && previousId) {
            [...labRoot.querySelectorAll(".lab-card")].find((card) => card.dataset.labEntry === previousId)?.focus({ preventScroll: true });
        }
    }
}

window.addEventListener("hashchange", renderLabRoute);
window.addEventListener("section-selected", (event) => {
    if (event.detail === "lab") renderLabRoute();
});
window.addEventListener("lab-entry-registered", (event) => {
    const entry = event.detail;
    const target = document.getElementById(entry.type === "repository" ? "lab-repositories" : "lab-snippets");
    const oldCard = [...labRoot.querySelectorAll(".lab-card")].find((card) => card.dataset.labEntry === entry.id);
    const card = window.Lab.createCard(entry);
    if (oldCard) oldCard.replaceWith(card);
    else target.append(card);
    renderLabRoute();
});

renderLabRoute();
Promise.allSettled(labEntryScripts.map((source) => new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = source;
    script.async = false;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
}))).then((results) => {
    labLoading = false;
    labLoadFailed = results.some((result) => result.status === "rejected");
    labRoot.querySelectorAll(".lab-grid").forEach((grid) => {
        grid.closest(".lab-category").hidden = grid.children.length === 0;
    });
    renderLabRoute();
});
