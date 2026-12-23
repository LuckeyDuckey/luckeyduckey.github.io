class RetroContent {
    async Initialize() {
        // Setup and configure WebGL2 etc...
        this.CanvasElement = document.getElementById("RetroContent");
        this.WebGL2 = this.CanvasElement.getContext("webgl2", {antialias: false});

        if (!this.WebGL2) {
            throw new Error(`WebGL2 not found`);
        }
        if (!this.WebGL2.getExtension("EXT_color_buffer_float")) {
            throw new Error(`Floating point color buffers are not supported`);
        }

        this.WebGL2.enable(this.WebGL2.DEPTH_TEST);
        this.WebGL2.enable(this.WebGL2.CULL_FACE);

        // Load shaders into programs and passes etc...
        this.ShadowPass = new ShadowPass(
            this.WebGL2,
            await Program.CreateProgram(this.WebGL2, "ShadowPass/Vertex", "ShadowPass/Fragment"),
        );
        this.GeometryPass = new GeometryPass(
            this.WebGL2,
            await Program.CreateProgram(this.WebGL2, "GeometryPass/Vertex", "GeometryPass/Fragment"),
        );
        this.LightingPass = new LightingPass(
            this.WebGL2,
            await Program.CreateProgram(this.WebGL2, "LightingPass/Vertex", "LightingPass/Fragment"),
        );
        this.PostProcessingPass = new PostProcessingPass(
            this.WebGL2,
            await Program.CreateProgram(this.WebGL2, "PostProcessingPass/Vertex", "PostProcessingPass/Fragment"),
        );
        this.AntiAliasingPass = new AntiAliasingPass(
            this.WebGL2,
            await Program.CreateProgram(this.WebGL2, "AntiAliasingPass/Vertex", "AntiAliasingPass/Fragment"),
        );

        // Load objects, materials, lights, etc...
        const MaterialsData = await Materials.CreateMaterials("RetroComputer");

        this.RetroComputerObject = new Object(
            this.WebGL2,
            new Transform([0.0, 0.0, 0.0], [0.0, 0.5, 0.0], [0.55, 0.55, 0.55]),
            await Mesh.CreateMesh("RetroComputer", MaterialsData),
            MaterialsData,
            new EmissionDefault(this.WebGL2),
        );
        this.RetroComputerScreenObject = new Object(
            this.WebGL2,
            new Transform([0.0, 0.0, 0.0], [0.0, 0.5, 0.0], [0.55, 0.55, 0.55]),
            await Mesh.CreateMesh("RetroComputerScreen", MaterialsData),
            MaterialsData,
            new EmissionTerminal(this.WebGL2),
        );
        
        this.FrontKeyLight = new Light(
            this.WebGL2,
            (new Transform([2.0, 2.25, 1.25])).SetRotationLookAtPosition([0.0, 0.0, 0.0]),
            [1.0, 0.9, 0.85],
            50.0,
            0.06,
            25.0,
        );
        this.BackRimLight = new Light(
            this.WebGL2,
            (new Transform([0.0, 2.0, -2.5])).SetRotationLookAtPosition([0.0, 0.0, 0.0]),
            [0.8, 0.95, 1.0],
            50.0,
            0.03,
            20.0,
        );
        this.MiddleScreenLight = new Light(
            this.WebGL2,
            (new Transform([0.0, 0.0, 0.115])).SetRotationLookAtPosition([0.0, 0.0, 1.0]),
            [1.0, 0.15, 0.0],
            0.5,
            0.02,
            140.0,
        );

        this.Objects = [this.RetroComputerObject, this.RetroComputerScreenObject];
        this.Lights = [this.FrontKeyLight, this.BackRimLight, this.MiddleScreenLight];
        this.Camera = new Camera(this.WebGL2, new Transform([0.0, 0.0, 0.0], [0.0, 0.0, 0.0]));

        return this;
    }

    Execute(ProgramTime = 0.0) {
        this.UpdateCanvasResolution();

        // Update step
        for (let Light of this.Lights) {
            Light.Update(ProgramTime);
        }
        let EmissionUpdated = false;
        for (let Object of this.Objects) {
            EmissionUpdated = Object.Update(ProgramTime) || EmissionUpdated;
        }
        this.Camera.Update(ProgramTime);
        
        // Tell the rendering passes if they need to render
        if (this.Camera.HasChanged || this.RetroComputerScreenObject.Emission.HasChanged) {
            this.GeometryPass.GeometryFrameCached = false;
            this.LightingPass.LightingFrameCached = false;
        }

        // Render step
        this.ShadowPass.Render(ProgramTime, this.Lights, this.Objects);
        this.GeometryPass.Render(ProgramTime, this.Camera, this.Objects);
        this.LightingPass.Render(ProgramTime, this.Camera, this.Lights, this.GeometryPass.GeometryFrameBuffer);
        this.PostProcessingPass.Render(ProgramTime, this.LightingPass.LightingFrameBuffer);
        this.AntiAliasingPass.Render(ProgramTime, this.PostProcessingPass.PostProcessingFrameBuffer);

        requestAnimationFrame((ProgramTime) => this.Execute(ProgramTime * 0.001));
    }

    UpdateCanvasResolution() {
        const ClientWidth = this.CanvasElement.clientWidth;
        const ClientHeight = this.CanvasElement.clientHeight;
        
        if (this.CanvasElement.width !== ClientWidth || this.CanvasElement.height !== ClientHeight) {
            this.CanvasElement.width = ClientWidth;
            this.CanvasElement.height = ClientHeight;
            
            this.GeometryPass.GeometryFrameCached = false;
            this.LightingPass.LightingFrameCached = false;
        }
    }
}
