#version 300 es

layout(location = 0) in vec4 VertexPosition;

out float FragmentDepth;

uniform mat4 ViewTransformMatrix;
uniform mat4 ClipMatrix;

void main() {
    FragmentDepth = -(ViewTransformMatrix * VertexPosition).z;

    gl_Position = ClipMatrix * VertexPosition;
}
