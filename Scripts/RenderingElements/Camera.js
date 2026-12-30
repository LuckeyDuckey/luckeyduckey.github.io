class Camera {
    constructor(WebGL2, Transform) {
        this.WebGL2 = WebGL2;
        this.HasChanged = true;
        this.Transform = Transform;
        this.MainContainer = document.getElementById("MainContainer");
    }

    Update(ProgramTime) {
        // Geometry is hidden when the screen is vertical so skip this function
        if (VerticalContentQuery.matches && ProgramTime !== 0.0) {
            return;
        }

        let ContentIterpolator = parseFloat(getComputedStyle(this.MainContainer).getPropertyValue("--ContentIterpolator"));
        this.Transform.SetTranslation([
            0.5 * ContentIterpolator,
            -0.1 * ContentIterpolator,
            0.75 + 0.25 * ContentIterpolator,
        ]);
        this.Transform.SetRotation([
            0.0,
            0.165 * ContentIterpolator,
            0.0,
        ]);
        
        let MatrixTransformOriginal = this.Transform.Matrix4x4;
        this.Transform.Update();
        this.HasChanged = this.Transform.Matrix4x4.some((Value, Index) => Value !== MatrixTransformOriginal[Index]);

        this.MatrixProjection = Matrix4x4.GetMatrixPerspectiveProjection(this.WebGL2.canvas.clientWidth / this.WebGL2.canvas.clientHeight, 65.0);
        this.MatrixView = Matrix4x4.Inverse(this.Transform.Matrix4x4);
        this.MatrixViewport = Matrix4x4.Multiply(
            this.MatrixProjection,
            this.MatrixView,
        );
    }
}
