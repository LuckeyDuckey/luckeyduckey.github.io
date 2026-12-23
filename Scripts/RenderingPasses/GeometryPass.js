class GeometryPass {
    constructor(WebGL2, Program) {
        this.WebGL2 = WebGL2;
        this.GeometryFrameCached = false;
        this.GeometryFrameBuffer = new FrameBuffer(this.WebGL2, [
            {
                Name: "Position",
                InternalFormat: this.WebGL2.RGBA16F,
                ExternalFormat: this.WebGL2.RGBA,
                DataType: this.WebGL2.HALF_FLOAT,
                Attachment: this.WebGL2.COLOR_ATTACHMENT0,
            },
            {
                Name: "Normal",
                InternalFormat: this.WebGL2.RGBA16F,
                ExternalFormat: this.WebGL2.RGBA,
                DataType: this.WebGL2.HALF_FLOAT,
                Attachment: this.WebGL2.COLOR_ATTACHMENT1,
            },
            {
                Name: "Color",
                InternalFormat: this.WebGL2.RGBA8,
                ExternalFormat: this.WebGL2.RGBA,
                DataType: this.WebGL2.UNSIGNED_BYTE,
                Attachment: this.WebGL2.COLOR_ATTACHMENT2,
            },
            {
                Name: "Emission",
                InternalFormat: this.WebGL2.RGBA8,
                ExternalFormat: this.WebGL2.RGBA,
                DataType: this.WebGL2.UNSIGNED_BYTE,
                Attachment: this.WebGL2.COLOR_ATTACHMENT3,
            },
            {
                Name: "Depth",
                InternalFormat: this.WebGL2.DEPTH_COMPONENT32F,
                ExternalFormat: this.WebGL2.DEPTH_COMPONENT,
                DataType: this.WebGL2.FLOAT,
                Attachment: this.WebGL2.DEPTH_ATTACHMENT,
            },
        ]);

        this.Program = Program;
        
        this.TransformMatrixUniformLocation = this.WebGL2.getUniformLocation(this.Program, "TransformMatrix");
        this.ClipMatrixUniformLocation = this.WebGL2.getUniformLocation(this.Program, "ClipMatrix");
        this.EmissionTextureUniformLocation = this.WebGL2.getUniformLocation(this.Program, "EmissionTexture");
    }

    Render(ProgramTime, Camera, Objects) {
        // Only render a frame when necessary to lighten the computational load
        if (this.GeometryFrameCached) {
            return;
        }

        this.GeometryFrameCached = true;
        this.GeometryFrameBuffer.Initialize(this.WebGL2.drawingBufferWidth, this.WebGL2.drawingBufferHeight);
        this.WebGL2.bindFramebuffer(this.WebGL2.FRAMEBUFFER, this.GeometryFrameBuffer.FrameBuffer);
        this.WebGL2.viewport(0, 0, this.WebGL2.canvas.clientWidth, this.WebGL2.canvas.clientHeight);

        this.WebGL2.clearColor(0.0, 0.0, 0.0, 0.0);
        this.WebGL2.clear(this.WebGL2.COLOR_BUFFER_BIT | this.WebGL2.DEPTH_BUFFER_BIT);
        
        // Hide the geometry when the screen is vertical
        if (VerticalContentQuery.matches) {
            this.GeometryFrameCached = false;
            return;
        }
        
        this.WebGL2.useProgram(this.Program);
        for (let Object of Objects) {
            this.WebGL2.bindVertexArray(Object.VertexArray);

            this.WebGL2.uniformMatrix4fv(this.TransformMatrixUniformLocation, false, Object.Transform.Matrix4x4);
            this.WebGL2.uniformMatrix4fv(this.ClipMatrixUniformLocation, false, Matrix4x4.Multiply(
                Camera.MatrixViewport,
                Object.Transform.Matrix4x4,
            ));

            this.WebGL2.activeTexture(this.WebGL2.TEXTURE0);
            this.WebGL2.bindTexture(this.WebGL2.TEXTURE_2D, Object.Emission.Texture);
            this.WebGL2.uniform1i(this.EmissionTextureUniformLocation, 0);

            for (const Material of Object.Materials) {
                this.WebGL2.uniform3fv(this.WebGL2.getUniformLocation(this.Program, `Materials[${Material.Id}].Color`), Material.Color);
                this.WebGL2.uniform1f(this.WebGL2.getUniformLocation(this.Program, `Materials[${Material.Id}].Metallicness`), Material.Metallicness);
                this.WebGL2.uniform1f(this.WebGL2.getUniformLocation(this.Program, `Materials[${Material.Id}].Roughness`), Material.Roughness);
            }

            this.WebGL2.drawArrays(this.WebGL2.TRIANGLES, 0, Object.Mesh.length / 9.0);
        }
    }
}
