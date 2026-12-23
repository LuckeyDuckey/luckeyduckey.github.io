#version 300 es

layout(location = 0) in vec4 VertexPosition;
layout(location = 1) in vec3 VertexNormal;
layout(location = 2) in vec2 VertexTextureCoordinate;
layout(location = 3) in float VertexMaterialId;

out vec3 FragmentPosition;
out vec3 FragmentNormal;
out vec2 FragmentTextureCoordinate;
flat out float FragmentMaterialId;

uniform mat4 TransformMatrix;
uniform mat4 ClipMatrix;

void main() {
    FragmentPosition = (TransformMatrix * VertexPosition).xyz;
    FragmentNormal = normalize(mat3(TransformMatrix) * VertexNormal);
    FragmentTextureCoordinate = VertexTextureCoordinate;
    FragmentMaterialId = VertexMaterialId;

    gl_Position = ClipMatrix * VertexPosition;
}
