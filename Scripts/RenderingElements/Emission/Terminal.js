class EmissionTerminal extends EmissionAbstract {
    constructor(WebGL2) {
        // Aspect ratio `X / Y` = 1.2221929105543987
        super(WebGL2, 1467, 1200);
        this.HasChanged = false;
        this.HasHandledEvent = true;

        this.TerminalCanvas = document.createElement("canvas");
        this.TerminalContext = this.TerminalCanvas.getContext("2d");

        if (!this.TerminalContext) {
            throw new Error("2D canvas context not found");
        }

        this.TerminalCanvas.width = this.Width;
        this.TerminalCanvas.height = this.Height;

        // Size of single character `this.TerminalContext.measureText("a")` = 17.59375 x 23.200000762939453
        this.TerminalTextBaseOffset = [118, 100];
        this.TerminalTextCharacterSize = [17.59375, 50.0];

        this.TerminalTextPageType = 0;
        this.TerminalTextPageScroll = 0;
        this.TerminalTextPageLineCountMaximum = 12;
        window.addEventListener("keydown", this.HandleTerminalEvent.bind(this));

        this.TerminalTextOutline = `
            ╔════════════════════════════════════════════════════════════════════╗
            ║ CHARLIE ASHTON :: PERSONAL SYSTEM                    SYSTEM v1.0.4 ║
            ╠════════════════════════════════════════════════════════════════════╣
            ║                                                                    ║
            ╠════════════════════════════════════════════════════════════════════╣
            ║                                                                    ║
            ║                                                                    ║
            ║                                                                    ║
            ║                                                                    ║
            ║                                                                    ║
            ║                                                                    ║
            ║                                                                    ║
            ║                                                                    ║
            ║                                                                    ║
            ║                                                                    ║
            ║                                                                    ║
            ║                                                                    ║
            ╠════════════════════════════════════════════════════════════════════╣
            ║        LEFT / RIGHT: SWITCH PAGES    UP / DOWN: SCROLL PAGE        ║
            ╚════════════════════════════════════════════════════════════════════╝
        `;

        this.TerminalTextPages = [`
            << ABOUT ME >>
            I'm a software developer with 8+ years of programming
            experience, driven by a passion for creating things, from
            graphical applications and game engines to tools and frameworks.
            Python is my language of choice but im more than capable with
            many others. My interests span graphics programming,
            cybersecurity, and deep learning, and I'm always exploring new
            technologies, wherever my curiosity takes me

            << LANGUAGES >>
            Python, C++, Javascript, HTML, CSS, PHP, SQL, RabbitMQ

            << LIBRARIES >>
            Laravel, OpenGL, WebGL2, React.js, Backbone.js, TensorFlow, Git
        `,`
            << PERSONAL PROJECTS >>
            Below is a small selection of personal projects that I've
            built over the years, the following are those which I'm most
            proud of, ranging from old experiments to more polished and
            complex, recent work

            * [2026] PERSONAL WEBSITE : WebGL2 portfolio website
            * [2025] PASSWORD VAULT : Password locker fernet encryption
            * [2025] FORBIDDEN : Visual demo Pygame and ModernGL
            * [2025] PYRA : GUI library for Python and Pygame
            * [2024] GLADOS TERMINAL : Chatbot of GLaDOS from Portal
            * [2023] LIGHTING ENGINE : 2D lighting framework Pygame
        `, `
            << EXPERIENCE >>
            My professional journey as a software developer began in 2024.
            However, my experience extends beyond what's listed below, as
            I've been programming as a hobby since I was around 12 years old

            * [Mar2026 - Present] JUNIOR SOFTWARE DEVELOPER : Go Live Data
            After completing my Level 4 Software Developer apprenticeship
            with a distinction (the highest possible grade), I progressed
            to a Junior Software Developer role. Since then, my
            responsibilities have continued to grow in complexity and
            impact as I've developed and demonstrated my abilities

            * [Sep2024 - Mar2026] APPRENTICE SOFTWARE DEVELOPER : Go Live Data
            Shortly after completing my A-levels, I joined Go Live Data as
            an Apprentice Software Developer. Working primarily with PHP,
            Laravel, JavaScript, Backbone.js, SQL and RabbitMQ, I
            contributed to unit testing, bug fixes, legacy code refactoring
            and new feature development across our platforms
        `];
    }

    HandleTerminalEvent(Event) {
        if (ActiveContentType !== 1 || Event.altKey || Event.ctrlKey || Event.metaKey) {
            return;
        }

        let EventKey = Event.key.toLowerCase();

        if (EventKey === "arrowleft" || EventKey === "a" || EventKey === "arrowright" || EventKey === "d") {
            this.HasHandledEvent = true;
            let EventDirection = EventKey === "arrowleft" || EventKey === "a" ? -1 : 1;
            Event.preventDefault();

            this.TerminalTextPageType = (this.TerminalTextPageType + EventDirection + 3) % 3;
            this.TerminalTextPageScroll = 0;
        }

        if (EventKey === "arrowup" || EventKey === "w" || EventKey === "arrowdown" || EventKey === "s") {
            this.HasHandledEvent = true;
            let EventDirection = EventKey === "arrowdown" || EventKey === "s" ? 1 : -1;
            Event.preventDefault();

            let TerminalTextPageLineCountCurrent = this.TerminalTextPages[this.TerminalTextPageType].split("\n").length - 2;
            let TerminalTextPageScrollMaximum = Math.max(0, TerminalTextPageLineCountCurrent - this.TerminalTextPageLineCountMaximum);
            this.TerminalTextPageScroll = Math.max(0, Math.min(TerminalTextPageScrollMaximum, this.TerminalTextPageScroll + EventDirection));
        }
    }

    Update(ProgramTime) {
        if (!this.HasHandledEvent) {
            this.HasChanged = false;
            this.HasHandledEvent = false;
            return;
        }
        this.HasChanged = true;
        this.HasHandledEvent = false;

        this.TerminalContext.fillStyle = "rgb(0, 0, 0)";
        this.TerminalContext.fillRect(0, 0, this.TerminalCanvas.width, this.TerminalCanvas.height);

        this.TerminalContext.font = "32px monospace";
        this.TerminalContext.textBaseline = "top";
        this.TerminalContext.textAlign = "left";

        // Render the outline of the terminal / static content
        this.TerminalContext.fillStyle = "rgb(255, 50, 0)";
        let TerminalTextOutlineLines = this.TerminalTextOutline.split("\n");
        for (let [TerminalTextOutlineIndex, TerminalTextOutlineLine] of TerminalTextOutlineLines.entries()) {
            this.RenderTerminalText(TerminalTextOutlineLine.trim(), [0, TerminalTextOutlineIndex - 1], false)
        }

        // Render the navigation elements
        this.RenderTerminalText("[0] ABOUT", [14, 3], this.TerminalTextPageType == 0)
        this.RenderTerminalText("[1] PROJECTS", [29, 3], this.TerminalTextPageType == 1)
        this.RenderTerminalText("[2] EXPERIENCE", [47, 3], this.TerminalTextPageType == 2)

        // Render the terminal page content
        this.TerminalContext.fillStyle = "rgb(255, 50, 0)";
        const TerminalTextPageLines = this.TerminalTextPages[this.TerminalTextPageType].split("\n").slice(
            this.TerminalTextPageScroll + 1, this.TerminalTextPageScroll + this.TerminalTextPageLineCountMaximum + 1
        );
        for (let [TerminalTextPageIndex, TerminalTextPageLine] of TerminalTextPageLines.entries()) {
            this.RenderTerminalText(TerminalTextPageLine.trim(), [2, TerminalTextPageIndex + 5], false)
        }

        let TerminalTextPageLineCountCurrent = this.TerminalTextPages[this.TerminalTextPageType].split("\n").length - 2;
        let TerminalTextPageLineMinimum = this.TerminalTextPageScroll;
        let TerminalTextPageLineMaximum = TerminalTextPageLineMinimum + Math.min(this.TerminalTextPageLineCountMaximum, TerminalTextPageLineCountCurrent);
        let TerminalTextPageLineProgress = `${TerminalTextPageLineMinimum}-${TerminalTextPageLineMaximum} / ${TerminalTextPageLineCountCurrent}`;
        this.RenderTerminalText(TerminalTextPageLineProgress, [67 - TerminalTextPageLineProgress.length, 16], true);

        this.WebGL2.bindTexture(this.WebGL2.TEXTURE_2D, this.Texture);
        this.WebGL2.texSubImage2D(this.WebGL2.TEXTURE_2D, 0, 0, 0, this.WebGL2.RGBA, this.WebGL2.UNSIGNED_BYTE, this.TerminalCanvas);
    }

    RenderTerminalText(TerminalText, TerminalTextIndexes, TerminalTextHighlighted) {
        if (TerminalTextHighlighted) {
            this.TerminalContext.fillStyle = "rgb(31, 6, 0)";
            this.TerminalContext.fillRect(
                this.TerminalTextBaseOffset[0] + this.TerminalTextCharacterSize[0] * (TerminalTextIndexes[0] - 1),
                this.TerminalTextBaseOffset[1] + this.TerminalTextCharacterSize[1] * TerminalTextIndexes[1] - 6,
                this.TerminalTextCharacterSize[0] * (TerminalText.length + 2),
                this.TerminalTextCharacterSize[1] - 6,
            );
        }

        this.TerminalContext.fillStyle = TerminalTextHighlighted ? "rgb(0, 0, 0)" : "rgb(255, 50, 0)";
        this.TerminalContext.fillText(
            TerminalText,
            this.TerminalTextBaseOffset[0] + this.TerminalTextCharacterSize[0] * TerminalTextIndexes[0],
            this.TerminalTextBaseOffset[1] + this.TerminalTextCharacterSize[1] * TerminalTextIndexes[1],
        );
    };
}
