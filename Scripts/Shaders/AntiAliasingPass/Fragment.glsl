#version 300 es

precision highp float;

out vec4 FragmentColorOut;

uniform sampler2D FragmentColorTexture;

float GetLumaValue(vec3 Color) {
    return dot(Color, vec3(0.299, 0.587, 0.114));
}

/*
Fast approximate anti-aliasing (FXAA), using the simplified variant rather than full FXAA 3.11, so there
is no end-of-edge search and no sub-pixel aliasing pass. Edges are found purely from luma, so this expects
display-referred input (tone mapped and sRGB encoded) and a texture with bilinear filtering, as the blur
taps land between texels
*/
vec3 GetAntiAliasingValue(vec3 FragmentColor, vec2 FragmentCoordinate) {
    vec2 TexelSize = 1.0 / vec2(textureSize(FragmentColorTexture, 0));

    float LumaCenter = GetLumaValue(FragmentColor);
    float LumaNorthWest = GetLumaValue(texture(FragmentColorTexture, FragmentCoordinate + vec2(-1.0, 1.0) * TexelSize).rgb);
    float LumaNorthEast = GetLumaValue(texture(FragmentColorTexture, FragmentCoordinate + vec2(1.0, 1.0) * TexelSize).rgb);
    float LumaSouthWest = GetLumaValue(texture(FragmentColorTexture, FragmentCoordinate + vec2(-1.0, -1.0) * TexelSize).rgb);
    float LumaSouthEast = GetLumaValue(texture(FragmentColorTexture, FragmentCoordinate + vec2(1.0, -1.0) * TexelSize).rgb);

    float LumaMinimum = min(LumaCenter, min(LumaNorthWest, min(LumaNorthEast, min(LumaSouthWest, LumaSouthEast))));
    float LumaMaximum = max(LumaCenter, max(LumaNorthWest, max(LumaNorthEast, max(LumaSouthWest, LumaSouthEast))));

    // Skip fragments who contain no visible edge
    if (LumaMaximum - LumaMinimum < max(0.0625, LumaMaximum * 0.125)) {
        return FragmentColor;
    }

    // Get luma edge which runs perpendicular to the luma gradient (scaled so its smallest component is about one texel)
    vec2 LumaEdgeVector = vec2(-((LumaNorthWest + LumaNorthEast) - (LumaSouthWest + LumaSouthEast)), (LumaNorthEast + LumaSouthEast) - (LumaNorthWest + LumaSouthWest));
    float LumaEdgeReduction = max((LumaNorthWest + LumaNorthEast + LumaSouthWest + LumaSouthEast) * 0.25 * (1.0 / 8.0), 1.0 / 128.0);
    LumaEdgeVector = clamp(LumaEdgeVector * 1.0 / (min(abs(LumaEdgeVector.x), abs(LumaEdgeVector.y)) + LumaEdgeReduction), -8.0, 8.0) * TexelSize;

    // Blur along the luma edge (a narrow 2-tap blur and a wide 4-tap blur)
    vec3 FragmentColorBlurredNarrow = 0.5 * (
        texture(FragmentColorTexture, FragmentCoordinate + LumaEdgeVector * (1.0 / 3.0 - 0.5)).rgb +
        texture(FragmentColorTexture, FragmentCoordinate + LumaEdgeVector * (2.0 / 3.0 - 0.5)).rgb
    );
    vec3 FragmentColorBlurredWide = 0.5 * FragmentColorBlurredNarrow + 0.25 * (
        texture(FragmentColorTexture, FragmentCoordinate + LumaEdgeVector * -0.5).rgb +
        texture(FragmentColorTexture, FragmentCoordinate + LumaEdgeVector * 0.5).rgb
    );

    // Choose a blurred color (based on whether the wide blur the local luma range)
    if (GetLumaValue(FragmentColorBlurredWide) < LumaMinimum || GetLumaValue(FragmentColorBlurredWide) > LumaMaximum) {
        return FragmentColorBlurredNarrow;
    }

    return FragmentColorBlurredWide;
}

void main() {
    vec2 FragmentCoordinate = gl_FragCoord.xy / vec2(textureSize(FragmentColorTexture, 0));

    vec3 FragmentColor = texture(FragmentColorTexture, FragmentCoordinate).rgb;

    FragmentColor = GetAntiAliasingValue(FragmentColor, FragmentCoordinate);

    FragmentColorOut = vec4(FragmentColor, 1.0);
}
