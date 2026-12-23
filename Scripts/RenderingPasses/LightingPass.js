class LightingPass {
    constructor(WebGL2, Program) {
        this.WebGL2 = WebGL2;
        this.LightingFrameCached = false;
        this.LightingFrameBuffer = new FrameBuffer(this.WebGL2, [
            {
                Name: "Color",
                InternalFormat: this.WebGL2.RGBA16F,
                ExternalFormat: this.WebGL2.RGBA,
                DataType: this.WebGL2.HALF_FLOAT,
                Attachment: this.WebGL2.COLOR_ATTACHMENT0,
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

        this.FragmentPositionTextureUniformLocation = this.WebGL2.getUniformLocation(this.Program, "FragmentPositionTexture");
        this.FragmentNormalTextureUniformLocation = this.WebGL2.getUniformLocation(this.Program, "FragmentNormalTexture");
        this.FragmentColorTextureUniformLocation = this.WebGL2.getUniformLocation(this.Program, "FragmentColorTexture");
        this.FragmentEmissionTextureUniformLocation = this.WebGL2.getUniformLocation(this.Program, "FragmentEmissionTexture");

        this.CameraProjectionMatrixUniformLocation = this.WebGL2.getUniformLocation(this.Program, "CameraProjectionMatrix");
        this.CameraTransformMatrixUniformLocation = this.WebGL2.getUniformLocation(this.Program, "CameraTransformMatrix");
    }

    Render(ProgramTime, Camera, Lights, GeometryFrameBuffer) {
        // Only render a frame when necessary to lighten the computational load
        if (this.LightingFrameCached) {
            return;
        }

        this.LightingFrameCached = true;
        this.LightingFrameBuffer.Initialize(this.WebGL2.drawingBufferWidth, this.WebGL2.drawingBufferHeight);
        this.WebGL2.bindFramebuffer(this.WebGL2.FRAMEBUFFER, this.LightingFrameBuffer.FrameBuffer);
        this.WebGL2.viewport(0, 0, this.WebGL2.canvas.clientWidth, this.WebGL2.canvas.clientHeight);

        this.WebGL2.clearColor(0.0, 0.0, 0.0, 0.0);
        this.WebGL2.clear(this.WebGL2.COLOR_BUFFER_BIT | this.WebGL2.DEPTH_BUFFER_BIT);
        
        // Hide the geometry when the screen is vertical
        if (VerticalContentQuery.matches) {
            this.LightingFrameCached = false;
            return;
        }

        this.WebGL2.useProgram(this.Program);
        this.WebGL2.bindVertexArray(this.VertexArray);

        this.WebGL2.activeTexture(this.WebGL2.TEXTURE0);
        this.WebGL2.bindTexture(this.WebGL2.TEXTURE_2D, GeometryFrameBuffer.Textures.Position);
        this.WebGL2.uniform1i(this.FragmentPositionTextureUniformLocation, 0);

        this.WebGL2.activeTexture(this.WebGL2.TEXTURE1);
        this.WebGL2.bindTexture(this.WebGL2.TEXTURE_2D, GeometryFrameBuffer.Textures.Normal);
        this.WebGL2.uniform1i(this.FragmentNormalTextureUniformLocation, 1);

        this.WebGL2.activeTexture(this.WebGL2.TEXTURE2);
        this.WebGL2.bindTexture(this.WebGL2.TEXTURE_2D, GeometryFrameBuffer.Textures.Color);
        this.WebGL2.uniform1i(this.FragmentColorTextureUniformLocation, 2);

        this.WebGL2.activeTexture(this.WebGL2.TEXTURE3);
        this.WebGL2.bindTexture(this.WebGL2.TEXTURE_2D, GeometryFrameBuffer.Textures.Emission);
        this.WebGL2.uniform1i(this.FragmentEmissionTextureUniformLocation, 3);
        
        this.WebGL2.uniformMatrix4fv(this.CameraProjectionMatrixUniformLocation, false, Camera.MatrixProjection);
        this.WebGL2.uniformMatrix4fv(this.CameraTransformMatrixUniformLocation, false, Camera.Transform.Matrix4x4);

        for (let LightIndex = 0; LightIndex < Lights.length; LightIndex++) {
            const Light = Lights[LightIndex];

            this.WebGL2.uniform3fv(this.WebGL2.getUniformLocation(this.Program, `Lights[${LightIndex}].Position`), Light.Transform.Translation);
            this.WebGL2.uniform3fv(this.WebGL2.getUniformLocation(this.Program, `Lights[${LightIndex}].Color`), Light.Color);
            this.WebGL2.uniform1f(this.WebGL2.getUniformLocation(this.Program, `Lights[${LightIndex}].Multiplier`), Light.Multiplier);
            this.WebGL2.uniform1f(this.WebGL2.getUniformLocation(this.Program, `Lights[${LightIndex}].Size`), Light.Size);
            this.WebGL2.uniformMatrix4fv(this.WebGL2.getUniformLocation(this.Program, `Lights[${LightIndex}].ProjectionMatrix`), false, Light.ShadowMatrixProjection);
            this.WebGL2.uniformMatrix4fv(this.WebGL2.getUniformLocation(this.Program, `Lights[${LightIndex}].ViewMatrix`), false, Light.ShadowMatrixView);

            this.WebGL2.activeTexture(this.WebGL2.TEXTURE4 + LightIndex);
            this.WebGL2.bindTexture(this.WebGL2.TEXTURE_2D, Light.ShadowFrameBuffer.Textures.ShadowMap);
            this.WebGL2.uniform1i(this.WebGL2.getUniformLocation(this.Program, `LightsShadowMaps[${LightIndex}]`), 4 + LightIndex);
        }

        this.WebGL2.drawArrays(this.WebGL2.TRIANGLES, 0, this.Mesh.length / 3.0);
    }
}
