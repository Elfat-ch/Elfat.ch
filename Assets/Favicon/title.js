(() => {
    const name = "Elfat";
    let length = 0;
    let deleting = false;
    let timer;
    let cursorVisible = true;
    let displayedName = "";
    let cursorTimer;

    function render() {
        document.title = displayedName + (cursorVisible ? "_" : "") || "\u200b";
    }

    function startCursor() {
        cursorTimer = window.setInterval(() => {
            cursorVisible = !cursorVisible;
            render();
        }, 500);
    }

    function step() {
        // Keep the empty step from displaying the page URL as the tab title.
        displayedName = name.slice(0, length);
        render();
        let delay = deleting ? 120 : 220;

        if (length === name.length && !deleting) {
            deleting = true;
            delay = 1800;
        } else if (length === 0 && deleting) {
            deleting = false;
            delay = 500;
        }

        length += deleting ? -1 : 1;
        timer = window.setTimeout(step, delay);
    }

    window.addEventListener("pagehide", () => {
        window.clearTimeout(timer);
        window.clearInterval(cursorTimer);
    });
    window.addEventListener("pageshow", event => {
        if (event.persisted) {
            step();
            startCursor();
        }
    });
    step();
    startCursor();
})();
