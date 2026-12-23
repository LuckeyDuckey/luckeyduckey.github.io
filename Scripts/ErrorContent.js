class ErrorContent {
    async Initialize() {
        this.ErrorContent = document.getElementById("ErrorContent");
        this.ErrorBody = document.getElementById("ErrorBody");
        this.ErrorCloseButton = document.getElementById("ErrorCloseButton");

        this.ErrorCloseButton.addEventListener("click", () => {
            this.ErrorContent.classList.remove("Open");
        });

        // Check for vertical screens (usually phones)
        VerticalContentQuery.addEventListener("change", Event => {
            if (Event.matches) {
                this.OpenError(
                    "This website is intended to be experienced on a computer with a horizontal screen. As such, in " +
                    "the current environment, some features are intentionally limited, and you won't get the full experience"
                );
            }
        });

        VerticalContentQuery.dispatchEvent(new MediaQueryListEvent("change", {
            matches: VerticalContentQuery.matches,
            media: VerticalContentQuery.media
        }));

        return this;
    }

    OpenError(Body) {
        this.ErrorBody.textContent = Body;
        this.ErrorContent.classList.add("Open");
    }
}
