class Mesh {
    static async CreateMesh(MeshPath, Materials) {
        const MeshSource = await this.LoadMeshSource(MeshPath);
        const MeshLines = MeshSource.split(/\r?\n/);
        const MeshData = [];

        const MeshVertexPositions = [];
        const MeshVertexNormals = [];
        const MeshVertexTextureCoordinates = [];
        let MeshVertexMaterial = null;
    
        for (let MeshLineIndex = 0; MeshLineIndex < MeshLines.length; MeshLineIndex++) {
            const [MeshLineCommand, ...MeshLineData] = MeshLines[MeshLineIndex].trim().split(/\s+/);

            if (["", "#", "o", "s", "mtllib"].includes(MeshLineCommand)) {
                continue;
            }

            if (MeshLineCommand === "v") {
                if (MeshLineData.length !== 3) {
                    throw new Error(`Mesh parsing failed (${MeshLineIndex + 1}): Invalid Position expected 3 values`);
                }

                MeshVertexPositions.push(MeshLineData.map((Value) => parseFloat(Value)));
            }

            else if (MeshLineCommand === "vn") {
                if (MeshLineData.length !== 3) {
                    throw new Error(`Mesh parsing failed (${MeshLineIndex + 1}): Invalid Normal expected 3 values`);
                }

                MeshVertexNormals.push(MeshLineData.map((Value) => parseFloat(Value)));
            }

            else if (MeshLineCommand === "vt") {
                if (MeshLineData.length !== 2) {
                    throw new Error(`Mesh parsing failed (${MeshLineIndex + 1}): Invalid TextureCoordinate expected 2 values`);
                }
                
                MeshVertexTextureCoordinates.push(MeshLineData.map((Value) => parseFloat(Value)));
            }

            else if (MeshLineCommand === "usemtl") {
                const Material = Materials.find((Material) => Material.Name === MeshLineData[0]);

                if (Material === undefined) {
                    throw new Error(`Mesh parsing failed (${MeshLineIndex + 1}): Invalid Material value`);
                }

                MeshVertexMaterial = Material.Id;
            }

            else if (MeshLineCommand === "f") {
                if (MeshLineData.length !== 3) {
                    throw new Error(`Mesh parsing failed (${MeshLineIndex + 1}): Invalid Face expected exactly 3 vertices`);
                }

                MeshLineData.map((Value) => {
                    const MeshFaceIndexes = Value.split("/").map((Value) => parseInt(Value) - 1);

                    if (MeshFaceIndexes.length !== 3) {
                        throw new Error(`Mesh parsing failed (${MeshLineIndex + 1}): Invalid Face expected Position / TextureCoordinate / Normal`);
                    }

                    MeshData.push(
                        ...MeshVertexPositions[MeshFaceIndexes[0]],
                        ...MeshVertexNormals[MeshFaceIndexes[2]],
                        ...MeshVertexTextureCoordinates[MeshFaceIndexes[1]],
                        MeshVertexMaterial,
                    );
                });
            }

            else {
                throw new Error(`Mesh parsing failed (${MeshLineIndex + 1}): Invalid OBJ command "${MeshLineCommand}"`);
            }
        }

        return new Float32Array(MeshData);
    }

    static async LoadMeshSource(MeshPath) {
        const RequestResponse = await fetch(`Data/Objects/${MeshPath}.obj?Version=${Date.now()}`);

        if (!RequestResponse.ok) {
            throw new Error(`Mesh Loading Failed: ${RequestResponse.status} ${RequestResponse.statusText}`);
        }

        return await RequestResponse.text();
    }
}
