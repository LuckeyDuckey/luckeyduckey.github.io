// -1 is LoadingContent, 0 is ModernContent, 1 is RetroContent
let ActiveContentType = -1;
let VerticalContentQuery = window.matchMedia("(max-width: 100vh)");

async function Main() {
    let ErrorContentInstance = await (new ErrorContent()).Initialize();

    try {
        let LoadingContentInstance = await (new LoadingContent()).Initialize();
        LoadingContentInstance.Execute();
    } catch (Error) {
        console.log(Error);
        ErrorContentInstance.OpenError(
            "The site ran into a problem while showing the loading screen. Some parts may not work " +
            "correctly, and you may not get the full experience I intended. Please refresh the page. If " +
            "the problem continues, then I apologize as the the site will likely remain incomplete / unusable",
        );
    }

    // Wait for all resources to load
    await new Promise(Resolve => window.addEventListener("load", Resolve, {once: true}));

    try {
        let RetroContentInstance = await (new RetroContent()).Initialize();
        RetroContentInstance.Execute();
    } catch (Error) {
        console.log(Error);
        ErrorContentInstance.OpenError(
            "The site ran into a problem while starting the 3D background. The main page may still " +
            "work correctly, but the experience will be incomplete. Please refresh the page. If the " +
            "problem continues, then I apologize as the the site will likely remain incomplete / unusable",
        );
    }

    // Set the active content type to Modern (0)
    ActiveContentType = 0;

    try {
        let ModernContentInstance = await (new ModernContent()).Initialize();
    } catch (Error) {
        console.log(Error);
        ErrorContentInstance.OpenError(
            "The site ran into a problem while starting the page's interactive features, such as " +
            "animations and technology carousels. Some parts may not work correctly, and you may not " +
            "get the full experience I intended. Please refresh the page. If the problem continues, then " +
            "I apologize as the the site will likely remain incomplete / unusable",
        );
    }
}

Main()
