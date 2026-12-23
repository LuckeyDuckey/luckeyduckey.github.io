class Program {
    static async CreateProgram(WebGL2, VertexShaderPath, FragmentShaderPath) {
        const Program = WebGL2.createProgram();
        const VertexShader = await this.CreateShader(WebGL2, WebGL2.VERTEX_SHADER, VertexShaderPath);
        const FragmentShader = await this.CreateShader(WebGL2, WebGL2.FRAGMENT_SHADER, FragmentShaderPath);

        WebGL2.attachShader(Program, VertexShader);
        WebGL2.attachShader(Program, FragmentShader);
        WebGL2.linkProgram(Program);

        const LinkingStatus = WebGL2.getProgramParameter(Program, WebGL2.LINK_STATUS);
        const LinkingInformation = WebGL2.getProgramInfoLog(Program);
        
        if (!LinkingStatus) {
            WebGL2.deleteProgram(Program);
            throw new Error(`Program linking failed: ${LinkingInformation}`);
        }

        return Program
    }

    static async CreateShader(WebGL2, ShaderType, ShaderPath) {
        const Shader = WebGL2.createShader(ShaderType);
        const ShaderSource = await this.LoadShaderSource(ShaderPath);

        WebGL2.shaderSource(Shader, ShaderSource);
        WebGL2.compileShader(Shader);

        const CompilationStatus = WebGL2.getShaderParameter(Shader, WebGL2.COMPILE_STATUS);
        const CompilationInformation = WebGL2.getShaderInfoLog(Shader);

        if (!CompilationStatus) {
            WebGL2.deleteShader(Shader);
            throw new Error(`Shader compilation failed: ${CompilationInformation}`);
        }

        return Shader;
    }

    static async LoadShaderSource(ShaderPath) {
        const RequestResponse = await fetch(`Scripts/Shaders/${ShaderPath}.glsl?Version=${Date.now()}`);

        if (!RequestResponse.ok) {
            throw new Error(`Shader loading failed: ${RequestResponse.status} ${RequestResponse.statusText}`);
        }

        return await RequestResponse.text();
    }
}
