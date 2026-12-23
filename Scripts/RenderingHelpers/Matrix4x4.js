class Matrix4x4 {
    static GetMatrixIdentity() {
        const MatrixIdentity = new Float32Array([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1,
        ]);

        return MatrixIdentity;
    }

    static GetMatrixPerspectiveProjection(AspectRatio, FieldOfView) {
        const NearClippingPlane = 0.01;
        const FarClippingPlane = 100.0;
        const ClippingPlanRangeInverse = 1.0 / (NearClippingPlane - FarClippingPlane);

        const FieldOfViewScalingFactor = 1.0 / Math.tan(FieldOfView * (Math.PI / 180.0) * 0.5);
    
        const MatrixPerspectiveProjection = new Float32Array([
            FieldOfViewScalingFactor / AspectRatio, 0, 0, 0,
            0, FieldOfViewScalingFactor, 0, 0,
            0, 0, (NearClippingPlane + FarClippingPlane) * ClippingPlanRangeInverse, -1.0,
            0, 0, NearClippingPlane * FarClippingPlane * ClippingPlanRangeInverse * 2.0, 0
        ]);

        return MatrixPerspectiveProjection;
    }

    static GetMatrixTranslation(Translation) {
        const [TranslationX, TranslationY, TranslationZ] = Translation;

        const MatrixTranslation = new Float32Array([
            1,  0,  0,  0,
            0,  1,  0,  0,
            0,  0,  1,  0,
            TranslationX, TranslationY, TranslationZ, 1,
        ]);

        return MatrixTranslation;
    }
    
    static GetMatrixRotation(Rotation) {
        const [RotationX, RotationY, RotationZ] = [...Rotation].map((Rotation) => {
            return {
                Sin: Math.sin(2.0 * Math.PI * Rotation),
                Cos: Math.cos(2.0 * Math.PI * Rotation),
            };
        });

        const MatrixRotationX = new Float32Array([
            1, 0, 0, 0,
            0, RotationX.Cos, RotationX.Sin, 0,
            0, -RotationX.Sin, RotationX.Cos, 0,
            0, 0, 0, 1,
        ]);
        const MatrixRotationY = new Float32Array([
            RotationY.Cos, 0, -RotationY.Sin, 0,
            0, 1, 0, 0,
            RotationY.Sin, 0, RotationY.Cos, 0,
            0, 0, 0, 1,
        ]);
        const MatrixRotationZ = new Float32Array([
            RotationZ.Cos, RotationZ.Sin, 0, 0,
            -RotationZ.Sin, RotationZ.Cos, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1,
        ]);

        return this.Multiply(MatrixRotationZ, MatrixRotationY, MatrixRotationX);
    }
    
    static GetMatrixScaling(Scaling) {
        const [ScalingX, ScalingY, ScalingZ] = Scaling;

        const MatrixScaling = new Float32Array([
            ScalingX, 0,  0,  0,
            0, ScalingY,  0,  0,
            0,  0, ScalingZ,  0,
            0,  0,  0,  1,
        ]);

        return MatrixScaling;
    }

    static Multiply(...Matricies) {
        let MatrixMultiply = this.GetMatrixIdentity();

        for (let MatrixIndex = 0; MatrixIndex < Matricies.length; MatrixIndex++) {
            const MatrixCurrent = Matricies[MatrixIndex];
            const MatrixNext = new Float32Array(16);

            for (let RowIndex = 0; RowIndex < 4; RowIndex++) {
                for (let ColumnIndex = 0; ColumnIndex < 4; ColumnIndex++) {
                    MatrixNext[RowIndex * 4 + ColumnIndex] =
                        MatrixCurrent[RowIndex * 4 + 0] * MatrixMultiply[ColumnIndex + 0] +
                        MatrixCurrent[RowIndex * 4 + 1] * MatrixMultiply[ColumnIndex + 4] +
                        MatrixCurrent[RowIndex * 4 + 2] * MatrixMultiply[ColumnIndex + 8] +
                        MatrixCurrent[RowIndex * 4 + 3] * MatrixMultiply[ColumnIndex + 12];
                }
            }

            MatrixMultiply = MatrixNext;
        }

        return MatrixMultiply;
    }

    static Inverse(Matrix) {
        const MatrixInverse = new Float32Array(16);

        for (let RowIndex = 0; RowIndex < 4; RowIndex++) {
            for (let ColumnIndex = 0; ColumnIndex < 4; ColumnIndex++) {
                const RowGroup = [0, 1, 2, 3].filter((Value) => Value !== RowIndex);
                const ColumnGroup = [0, 1, 2, 3].filter((Value) => Value !== ColumnIndex);

                const SampleGroup = (RowIndex, ColumnIndex) => {
                    // Note that Inverse performs a sort of Transpose which is why we flip the indexes here
                    return Matrix[ColumnGroup[ColumnIndex] * 4 + RowGroup[RowIndex]];
                };

                const Matrix3x3 = new Float32Array([
                    SampleGroup(0, 0), SampleGroup(0, 1), SampleGroup(0, 2),
                    SampleGroup(1, 0), SampleGroup(1, 1), SampleGroup(1, 2),
                    SampleGroup(2, 0), SampleGroup(2, 1), SampleGroup(2, 2),
                ]);
                const Determinant3x3 = 
                    Matrix3x3[0] * (Matrix3x3[4] * Matrix3x3[8] - Matrix3x3[5] * Matrix3x3[7]) -
                    Matrix3x3[1] * (Matrix3x3[3] * Matrix3x3[8] - Matrix3x3[5] * Matrix3x3[6]) +
                    Matrix3x3[2] * (Matrix3x3[3] * Matrix3x3[7] - Matrix3x3[4] * Matrix3x3[6]);

                MatrixInverse[RowIndex * 4 + ColumnIndex] = Determinant3x3 * ((RowIndex + ColumnIndex) % 2 ? -1 : 1);
            }
        }
        
        const Determinant = Matrix[0] * MatrixInverse[0] + Matrix[1] * MatrixInverse[4] + Matrix[2] * MatrixInverse[8] + Matrix[3] * MatrixInverse[12];

        if (Determinant === 0) {
            throw new Error(`Matrix4x4 is not invertible`);
        }

        return MatrixInverse.map(Value => Value / Determinant);
    }
}
