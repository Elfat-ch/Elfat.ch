(() => {
    const entries = new Map();
    const sourceCache = new Map();

    function createLabIcon(entry) {
        const isRepository = entry.type === "repository";
        const image = document.createElement("img");
        image.src = isRepository ? "Assets/icons/repo-16.svg" : "Assets/icons/app.svg";
        image.alt = "";
        image.width = 32;
        image.height = 32;
        image.className = isRepository ? "lab-repo-icon" : "lab-app-icon";
        return image;
    }

    function appendLabText(parent, text) {
        // I link sono creati come elementi; HTML e script scritti nel testo non vengono eseguiti.
        const links = /\[([^\]]+)\]\(([^\s)]+)\)/g;
        let end = 0;
        for (const match of text.matchAll(links)) {
            parent.append(document.createTextNode(text.slice(end, match.index)));
            let url;
            try { url = new URL(match[2], location.href); } catch { url = null; }
            if (url && ["http:", "https:", "mailto:"].includes(url.protocol)) {
                const link = document.createElement("a");
                link.textContent = match[1];
                link.href = url.href;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                parent.append(link);
            } else {
                parent.append(document.createTextNode(match[0]));
            }
            end = match.index + match[0].length;
        }
        parent.append(document.createTextNode(text.slice(end)));
    }

    async function copyLabCode(text) {
        if (navigator.clipboard?.writeText) {
            try { await navigator.clipboard.writeText(text); return; } catch { /* Usa il fallback locale. */ }
        }
        const field = document.createElement("textarea");
        field.value = text;
        field.readOnly = true;
        field.style.cssText = "position:fixed;top:0;left:0;opacity:0";
        document.body.append(field);
        field.select();
        field.setSelectionRange(0, text.length);
        let copied = false;
        try { copied = document.execCommand("copy"); } finally { field.remove(); }
        if (!copied) throw new Error("Clipboard unavailable");
    }

    function createLabCodeBlock(source, requestedLanguage) {
        const labCopyStatus = document.getElementById("lab-copy-status");
        const aliases = { "c++": "cpp", "c#": "csharp", html: "xml", js: "javascript", py: "python", bat: "batch", cmd: "batch", dos: "batch", ps1: "powershell" };
        const name = requestedLanguage.toLowerCase() || "text";
        const language = aliases[name] || name;
        const block = document.createElement("div");
        block.className = "lab-code-block";
        const toolbar = document.createElement("div");
        toolbar.className = "lab-code-toolbar";
        const label = document.createElement("span");
        label.textContent = name.toUpperCase();
        const copy = document.createElement("button");
        copy.type = "button";
        copy.className = "lab-copy-button";
        copy.setAttribute("aria-label", `Copy ${name} code`);
        const copyIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        copyIcon.setAttribute("viewBox", "0 0 16 16");
        copyIcon.setAttribute("width", "16");
        copyIcon.setAttribute("height", "16");
        copyIcon.setAttribute("fill", "currentColor");
        copyIcon.setAttribute("aria-hidden", "true");
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("fill-rule", "evenodd");
        path.setAttribute("d", "M4 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1zM2 5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1h1v1a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1v1z");
        copyIcon.append(path);
        const copyLabel = document.createElement("span");
        copyLabel.textContent = "Copy";
        copy.append(copyIcon, copyLabel);
        toolbar.append(label, copy);
        const pre = document.createElement("pre");
        pre.tabIndex = 0;
        pre.setAttribute("aria-label", `${name} code`);
        const lineNumbers = document.createElement("span");
        lineNumbers.className = "lab-line-numbers";
        lineNumbers.setAttribute("aria-hidden", "true");
        lineNumbers.textContent = source.split("\n").map((_, index) => index + 1).join("\n");
        const code = document.createElement("code");
        code.textContent = source;
        code.className = `language-${window.hljs?.getLanguage(language) ? language : "plaintext"}`;
        pre.append(lineNumbers, code);
        block.append(toolbar, pre);
        window.hljs?.highlightElement(code);
        let resetTimer;
        copy.addEventListener("click", async () => {
            clearTimeout(resetTimer);
            try {
                await copyLabCode(source);
                copyLabel.textContent = "Copied";
                labCopyStatus.textContent = "";
            } catch {
                const selection = window.getSelection();
                const range = document.createRange();
                range.selectNodeContents(code);
                selection.removeAllRanges();
                selection.addRange(range);
                labCopyStatus.textContent = "Copy is unavailable in this browser. The code is selected for manual copying.";
            }
            copy.focus({ preventScroll: true });
            resetTimer = setTimeout(() => { copyLabel.textContent = "Copy"; }, 2000);
        });
        return block;
    }

    function renderLabMarkdown(markdown, parent) {
        const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
        for (let i = 0; i < lines.length;) {
            const fence = lines[i].match(/^\s{0,3}```([\w+#.-]*)\s*$/);
            if (fence) {
                const code = [];
                i++;
                while (i < lines.length && !/^\s{0,3}```\s*$/.test(lines[i])) code.push(lines[i++]);
                if (i < lines.length) i++;
                parent.append(createLabCodeBlock(code.join("\n"), fence[1]));
            } else if (!lines[i].trim()) {
                i++;
            } else if (/^!\[([^\]]*)\]\(([^)]+)\)\s*$/.test(lines[i])) {
                const match = lines[i++].match(/^!\[([^\]]*)\]\(([^)]+)\)\s*$/);
                let url;
                try { url = new URL(match[2].trim(), document.baseURI); } catch { url = null; }
                if (!url || !["http:", "https:", "file:"].includes(url.protocol)) continue;
                const button = document.createElement("button");
                button.type = "button";
                button.className = "gallery-item lab-image";
                button.setAttribute("aria-label", `Enlarge ${match[1] || "image"}`);
                button.setAttribute("aria-haspopup", "dialog");
                button.setAttribute("aria-controls", "gallery-viewer");
                const image = document.createElement("img");
                image.src = url.href;
                image.alt = match[1];
                image.loading = "lazy";
                button.append(image);
                parent.append(button);
            } else if (/^#{1,4}\s+/.test(lines[i])) {
                const heading = lines[i++].match(/^(#{1,4})\s+(.*)$/);
                const element = document.createElement(`h${Math.max(2, heading[1].length)}`);
                appendLabText(element, heading[2]);
                parent.append(element);
            } else if (/^[-*]\s+/.test(lines[i])) {
                const list = document.createElement("ul");
                while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
                    const item = document.createElement("li");
                    appendLabText(item, lines[i++].replace(/^[-*]\s+/, ""));
                    list.append(item);
                }
                parent.append(list);
            } else {
                const paragraph = [];
                do { paragraph.push(lines[i++]); }
                while (i < lines.length && lines[i].trim() && !/^\s{0,3}```|^#{1,4}\s+|^[-*]\s+|^!\[.*\]\(.*\)\s*$/.test(lines[i]));
                const element = document.createElement("p");
                appendLabText(element, paragraph.join(" "));
                parent.append(element);
            }
        }
    }

    async function readLabSource(file) {
        // I sorgenti vengono letti come testo, mai eseguiti.
        if (location.protocol === "file:") {
            if (!sourceCache.has(file.path)) throw new Error("Source preview unavailable");
            return sourceCache.get(file.path);
        }
        const response = await fetch(new URL(file.path, document.baseURI), { cache: "no-store" });
        if (!response.ok) throw new Error("Source unavailable");
        const bytes = await response.arrayBuffer();
        let text;
        try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
        catch { text = new TextDecoder("windows-1252").decode(bytes); }
        return text.replace(/\r\n?/g, "\n");
    }

    function createLabSourceFiles(files) {
        const section = document.createElement("section");
        section.className = "lab-source-files";
        const heading = document.createElement("h2");
        heading.textContent = "Source files";
        section.append(heading);
        for (const file of files) {
            const fileSection = document.createElement("section");
            fileSection.className = "lab-source-file";
            const title = document.createElement("h3");
            title.textContent = file.name;
            const body = document.createElement("div");
            body.className = "lab-source-body";
            body.setAttribute("aria-busy", "true");
            const status = document.createElement("p");
            status.className = "lab-source-status";
            status.setAttribute("role", "status");
            status.textContent = "Loading source...";
            body.append(status);
            fileSection.append(title, body);
            readLabSource(file).then((source) => {
                body.replaceChildren(createLabCodeBlock(source, file.language || "text"));
            }).catch(() => {
                status.textContent = "This source file could not be loaded. Reload the page to try again.";
            }).finally(() => {
                body.setAttribute("aria-busy", "false");
            });
            section.append(fileSection);
        }
        return section;
    }

    function createLabDownloads(downloads) {
        const group = document.createElement("div");
        group.className = "lab-downloads";
        for (const item of downloads) {
            const link = document.createElement("a");
            link.className = "lab-download";
            link.href = item.path;
            link.download = item.filename || "";
            link.textContent = item.label;
            group.append(link);
        }
        return group;
    }

    function createLabVideos(videos) {
        const group = document.createElement("div");
        group.className = "lab-videos";
        for (const item of videos) {
            const section = document.createElement("section");
            const title = document.createElement("h2");
            title.textContent = item.title;
            section.append(title);
            if (item.description) {
                const description = document.createElement("p");
                description.textContent = item.description;
                section.append(description);
            }
            const video = document.createElement("video");
            video.className = "lab-video";
            video.src = item.path;
            video.controls = true;
            video.playsInline = true;
            video.preload = "metadata";
            video.setAttribute("aria-label", item.title);
            section.append(video);
            group.append(section);
        }
        return group;
    }

    function renderLabEntry(entry) {
        document.getElementById("lab-copy-status").textContent = "";
        document.getElementById("lab-detail-title").textContent = entry.title;
        document.getElementById("lab-detail-type").textContent = entry.type === "repository" ?
            (entry.repositoryUrl ? "GitHub repository" : "Source repository") : "Code snippet";
        document.getElementById("lab-detail-icon").replaceChildren(createLabIcon(entry));
        const link = document.getElementById("lab-repository-link");
        link.hidden = true;
        link.removeAttribute("href");
        if (entry.type === "repository" && /^https:\/\/github\.com\//i.test(entry.repositoryUrl || "")) {
            link.href = entry.repositoryUrl;
            link.hidden = false;
        }
        const content = document.getElementById("lab-detail-content");
        content.querySelectorAll("video").forEach((video) => video.pause());
        content.replaceChildren();
        renderLabMarkdown(entry.description || "", content);
        if (entry.notice) {
            const notice = document.createElement("p");
            notice.className = "lab-support-notice";
            notice.textContent = entry.notice;
            content.append(notice);
        }
        if (entry.downloads?.length) content.append(createLabDownloads(entry.downloads));
        renderLabMarkdown(entry.content || "", content);
        if (entry.videos?.length) content.append(createLabVideos(entry.videos));
        if (entry.sourceFiles?.length) content.append(createLabSourceFiles(entry.sourceFiles));
    }

    function createLabCard(entry) {
        const card = document.createElement("a");
        card.className = "lab-card";
        card.dataset.labEntry = entry.id;
        card.href = `#lab/${encodeURIComponent(entry.id)}`;
        const header = document.createElement("span");
        header.className = "lab-card-header";
        const title = document.createElement("span");
        title.className = "lab-card-title";
        title.textContent = entry.title;
        header.append(createLabIcon(entry), title);
        const summary = document.createElement("span");
        summary.className = "lab-summary";
        summary.textContent = (entry.description || "").replace(/^#{1,6}\s+.*$/gm, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\s+/g, " ").trim();
        const view = document.createElement("span");
        view.className = "project-card-link";
        view.textContent = "View details";
        const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        arrow.setAttribute("class", "forward-icon");
        arrow.setAttribute("viewBox", "0 0 16 16");
        arrow.setAttribute("aria-hidden", "true");
        arrow.setAttribute("focusable", "false");
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("fill-rule", "evenodd");
        path.setAttribute("d", "M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8");
        arrow.append(path);
        view.append(arrow);
        card.append(header, summary, view);
        return card;
    }

    window.Lab = Object.freeze({
        registerSources(files) {
            Object.entries(files).forEach(([path, source]) => sourceCache.set(path, source));
        },
        registerEntry(entry) {
            entries.set(entry.id, entry);
            window.dispatchEvent(new CustomEvent("lab-entry-registered", { detail: entry }));
        },
        getEntry: (id) => entries.get(id),
        createCard: createLabCard,
        renderEntry: renderLabEntry,
        renderMarkdown: renderLabMarkdown,
        createCodeBlock: createLabCodeBlock
    });
})();
