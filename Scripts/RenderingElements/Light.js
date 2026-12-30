class Light {
    constructor(WebGL2, Transform, Color, Multiplier, Size, FieldOfView) {
        this.WebGL2 = WebGL2;
        this.ShadowFrameBuffer = new FrameBuffer(this.WebGL2, [
            {
                Name: "ShadowMap",
                InternalFormat: this.WebGL2.R32F,
                ExternalFormat: this.WebGL2.RED,
                DataType: this.WebGL2.FLOAT,
                Attachment: this.WebGL2.COLOR_ATTACHMENT0,
            },
            {
                Name: "Depth",
                InternalFormat: this.WebGL2.DEPTH_COMPONENT32F,
                ExternalFormat: this.WebGL2.DEPTH_COMPONENT,
                DataType: this.WebGL2.FLOAT,
                Attachment: this.WebGL2.DEPTH_ATTACHMENT,
            },
        ]);
        this.ShadowWidth = 2048;
        this.ShadowHeight = 2048;
        this.FieldOfView = FieldOfView;
        
        this.Transform = Transform;
        this.Color = Color;
        this.Multiplier = Multiplier;
        this.Size = Size;
    }

    Update(ProgramTime) {
        // Geometry is hidden when the screen is vertical so skip this function
        if (VerticalContentQuery.matches && ProgramTime !== 0.0) {
            return;
        }

        this.Transform.Update();

        this.ShadowMatrixProjection = Matrix4x4.GetMatrixPerspectiveProjection(this.ShadowWidth / this.ShadowHeight, this.FieldOfView);
        this.ShadowMatrixView = Matrix4x4.Inverse(this.Transform.Matrix4x4);
        this.ShadowMatrixViewport = Matrix4x4.Multiply(
            this.ShadowMatrixProjection,
            this.ShadowMatrixView,
        );
    }
}
