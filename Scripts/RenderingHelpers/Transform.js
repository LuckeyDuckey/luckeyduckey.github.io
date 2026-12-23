class Transform {
    constructor(
        Translation = [0.0, 0.0, 0.0],
        Rotation = [0.0, 0.0, 0.0],
        Scaling = [1.0, 1.0, 1.0],
    ) {
        this.Translation = new Float32Array(Translation);
        this.Rotation = new Float32Array(Rotation);
        this.Scaling = new Float32Array(Scaling);

        this.Matrix4x4 = Matrix4x4.Multiply(
            Matrix4x4.GetMatrixTranslation(this.Translation),
            Matrix4x4.GetMatrixRotation(this.Rotation),
            Matrix4x4.GetMatrixScaling(this.Scaling),
        );
        this.HasChanged = false;
    }

    SetTranslation(Values) {
        this.Translation.set(Values);
        this.HasChanged = true;
        return this;
    }

    SetRotation(Values) {
        this.Rotation.set(Values);
        this.HasChanged = true;
        return this;
    }

    SetScaling(Values) {
        this.Scaling.set(Values);
        this.HasChanged = true;
        return this;
    }

    SetRotationLookAtPosition(Position) {
        const Direction = [
            Position[0] - this.Translation[0],
            Position[1] - this.Translation[1],
            Position[2] - this.Translation[2],
        ];

        return this.SetRotation([
            Math.asin(Direction[1] / Math.hypot(Direction[0], Direction[1], Direction[2])) / (2.0 * Math.PI),
            Math.atan2(-Direction[0], -Direction[2]) / (2.0 * Math.PI),
            0.0,
        ]);
    }

    Update() {
        if (!this.HasChanged) {
            return;
        }
        this.HasChanged = false;

        this.Matrix4x4 = Matrix4x4.Multiply(
            Matrix4x4.GetMatrixTranslation(this.Translation),
            Matrix4x4.GetMatrixRotation(this.Rotation),
            Matrix4x4.GetMatrixScaling(this.Scaling),
        );
    }
}
