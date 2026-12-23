class PostProcessingPass {
    constructor(WebGL2, Program) {
        this.WebGL2 = WebGL2;
        this.PostProcessingFrameBuffer = new FrameBuffer(this.WebGL2, [
            {
                Name: "Color",
                InternalFormat: this.WebGL2.RGBA8,
                ExternalFormat: this.WebGL2.RGBA,
                DataType: this.WebGL2.UNSIGNED_BYTE,
                Attachment: this.WebGL2.COLOR_ATTACHMENT0,
                Filter: this.WebGL2.LINEAR,
            },
        ]);

        this.Program = Program;
        this.Mesh = new Float32Array([
            -1.0, 1.0, 0.0,
            -1.0, -1.0, 0.0,
            1.0, 1.0, 0.0,
            1.0, -1.0, 0.0,
            1.0, 1.0, 0.0,
            -1.0, -1.0, 0.0,
        ]);

        this.VertexBuffer = this.WebGL2.createBuffer();
        this.WebGL2.bindBuffer(this.WebGL2.ARRAY_BUFFER, this.VertexBuffer);
        this.WebGL2.bufferData(this.WebGL2.ARRAY_BUFFER, this.Mesh, this.WebGL2.STATIC_DRAW);

        this.VertexArray = this.WebGL2.createVertexArray();
        this.WebGL2.bindVertexArray(this.VertexArray);

        this.WebGL2.enableVertexAttribArray(0);
        this.WebGL2.vertexAttribPointer(0, 3, this.WebGL2.FLOAT, false, 12, 0);
        
        this.ProgramTimeUniformLocation = this.WebGL2.getUniformLocation(this.Program, "ProgramTime");
        this.FragmentColorTextureUniformLocation = this.WebGL2.getUniformLocation(this.Program, "FragmentColorTexture");
    }

    Render(ProgramTime, LightingFrameBuffer) {
        this.PostProcessingFrameBuffer.Initialize(this.WebGL2.drawingBufferWidth, this.WebGL2.drawingBufferHeight);
        this.WebGL2.bindFramebuffer(this.WebGL2.FRAMEBUFFER, this.PostProcessingFrameBuffer.FrameBuffer);
        this.WebGL2.viewport(0, 0, this.WebGL2.canvas.clientWidth, this.WebGL2.canvas.clientHeight);

        this.WebGL2.clearColor(0.0, 0.0, 0.0, 0.0);
        this.WebGL2.clear(this.WebGL2.COLOR_BUFFER_BIT | this.WebGL2.DEPTH_BUFFER_BIT);

        this.WebGL2.useProgram(this.Program);
        this.WebGL2.bindVertexArray(this.VertexArray);
        
        this.WebGL2.uniform1f(this.ProgramTimeUniformLocation, ProgramTime);

        this.WebGL2.activeTexture(this.WebGL2.TEXTURE0);
        this.WebGL2.bindTexture(this.WebGL2.TEXTURE_2D, LightingFrameBuffer.Textures.Color);
        this.WebGL2.uniform1i(this.FragmentColorTextureUniformLocation, 0);

        this.WebGL2.drawArrays(this.WebGL2.TRIANGLES, 0, this.Mesh.length / 3.0);
    }
}
