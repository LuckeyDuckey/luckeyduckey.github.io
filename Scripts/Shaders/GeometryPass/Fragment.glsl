#version 300 es

precision highp float;

in vec3 FragmentPosition;
in vec3 FragmentNormal;
in vec2 FragmentTextureCoordinate;
flat in float FragmentMaterialId;

layout(location = 0) out vec4 GeometryPosition;
layout(location = 1) out vec4 GeometryNormal;
layout(location = 2) out vec4 GeometryColor;
layout(location = 3) out vec4 GeometryEmission;

struct MaterialData {
    vec3 Color;
    float Metallicness;
    float Roughness;
};

uniform MaterialData Materials[8];
uniform sampler2D EmissionTexture;

void main() {
    MaterialData FragmentMaterial = Materials[int(FragmentMaterialId)];

    GeometryPosition = vec4(FragmentPosition, 1.0);
    GeometryNormal = vec4(normalize(FragmentNormal), FragmentMaterial.Roughness);
    GeometryColor = vec4(FragmentMaterial.Color, FragmentMaterial.Metallicness);
    GeometryEmission = texture(EmissionTexture, FragmentTextureCoordinate.yx);
}
