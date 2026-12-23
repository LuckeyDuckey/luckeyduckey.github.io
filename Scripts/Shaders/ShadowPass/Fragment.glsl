#version 300 es

precision highp float;

in float FragmentDepth;

layout(location = 0) out float GeometryDepth;

void main() {
    GeometryDepth = FragmentDepth;
}
