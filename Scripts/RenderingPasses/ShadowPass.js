class ShadowPass {
    constructor(WebGL2, Program) {
        this.WebGL2 = WebGL2;
        this.Program = Program;

        this.ViewTransformMatrixUniformLocation = this.WebGL2.getUniformLocation(this.Program, "ViewTransformMatrix");
        this.ClipMatrixUniformLocation = this.WebGL2.getUniformLocation(this.Program, "ClipMatrix");
    }

    Render(ProgramTime, Lights, Objects) {
        // Ensure shadow maps are only rendered once (since the scene is static)
        if (ProgramTime !== 0.0) {
            return;
        }

        for (let Light of Lights) {
            Light.ShadowFrameBuffer.Initialize(Light.ShadowWidth, Light.ShadowHeight);
            this.WebGL2.bindFramebuffer(this.WebGL2.FRAMEBUFFER, Light.ShadowFrameBuffer.FrameBuffer);
            this.WebGL2.viewport(0, 0, Light.ShadowWidth, Light.ShadowHeight);

            // Clear color is equal to the far plane since its a depth map
            this.WebGL2.clearColor(100.0, 0.0, 0.0, 0.0);
            this.WebGL2.clear(this.WebGL2.COLOR_BUFFER_BIT | this.WebGL2.DEPTH_BUFFER_BIT);
            
            this.WebGL2.useProgram(this.Program);
            for (let Object of Objects) {
                this.WebGL2.bindVertexArray(Object.VertexArray);

                this.WebGL2.uniformMatrix4fv(this.ViewTransformMatrixUniformLocation, false, Matrix4x4.Multiply(
                    Light.ShadowMatrixView,
                    Object.Transform.Matrix4x4,
                ));
                this.WebGL2.uniformMatrix4fv(this.ClipMatrixUniformLocation, false, Matrix4x4.Multiply(
                    Light.ShadowMatrixViewport,
                    Object.Transform.Matrix4x4,
                ));

                this.WebGL2.drawArrays(this.WebGL2.TRIANGLES, 0, Object.Mesh.length / 9.0);
            }
        }
    }
}
