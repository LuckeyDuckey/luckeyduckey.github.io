class Materials {
    static async CreateMaterials(MaterialsPath) {
        const MaterialsSource = await this.LoadMaterialsSource(MaterialsPath);
        const MaterialsData = [];

        for (const MaterialName in MaterialsSource) {
            const MaterialData = MaterialsSource[MaterialName];

            if (!Array.isArray(MaterialData.Color) || MaterialData.Color.length !== 3) {
                throw new Error(`Material parsing failed (${MaterialName}): Invalid Color expected 3 values`);
            }

            if (typeof MaterialData.Metallicness !== "number") {
                throw new Error(`Material parsing failed (${MaterialName}): Invalid Metallicness value`);
            }

            if (typeof MaterialData.Roughness !== "number") {
                throw new Error(`Material parsing failed (${MaterialName}): Invalid Roughness value`);
            }

            MaterialsData.push({
                Id: MaterialsData.length,
                Name: MaterialName,
                Color: MaterialData.Color,
                Metallicness: MaterialData.Metallicness,
                Roughness: MaterialData.Roughness,
            });
        }

        return MaterialsData;
    }

    static async LoadMaterialsSource(MaterialsPath) {
        const RequestResponse = await fetch(`Data/Materials/${MaterialsPath}.json?Version=${Date.now()}`);

        if (!RequestResponse.ok) {
            throw new Error(`Material Loading Failed: ${RequestResponse.status} ${RequestResponse.statusText}`);
        }

        return await RequestResponse.json();
    }
}
