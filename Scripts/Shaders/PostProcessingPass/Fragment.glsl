#version 300 es

precision highp float;

out vec4 FragmentColorOut;

uniform float ProgramTime;

uniform sampler2D FragmentColorTexture;

const float Pi = 3.14159265359;

float InterleavedGradientDistribution(vec2 SampleCoordinate) {
    return fract(52.9829189 * fract(dot(SampleCoordinate, vec2(0.06711056, 0.00583715))));
}

vec3 GetBackgroundWavesValue(vec2 FragmentCoordinate) {
    float WavesCount = 10.0;
    float WavesThickness = 0.0075;
    vec3 WavesColor = vec3(1.0, 0.35, 0.1);

	vec2 WavesCoordinate = FragmentCoordinate * 2.0 - 1.0;
    float WavesFrequency = 3.0 * WavesCoordinate.x + ProgramTime;
    float WavesAmplitude = 0.075 * smoothstep(1.5, 0.0, abs(WavesCoordinate.x));
	
	float WavesIntensity = 0.0;
	for(float WaveIndex = 1.0; WaveIndex <= WavesCount; WaveIndex++) {
		float WaveIntensity = abs(WavesThickness / (WavesCoordinate.y + WavesAmplitude * WaveIndex *
            sin(WavesFrequency + cos(WaveIndex / WavesCount * Pi + ProgramTime) * 0.25)));

        // Use the InterleavedGradientDistribution to reduce visible color banding
		WavesIntensity += WaveIntensity * (0.9 + InterleavedGradientDistribution(gl_FragCoord.xy) * 0.2);
	}
	
	return WavesColor * min(pow(WavesIntensity, 1.15), 3.0) * 0.05;
}

/*
AgX tone mapping, maps linear HDR values to LDR values. The input is first moved into the AgX working
space (using a desaturating matrix that gives AgX its highlight rolloff), then encoded in log2 over a fixed
range of stops, and finally passed through the sigmoid function

This uses a Polynomial fit of the AgX sigmoid (default contrast look). Which takes log encoded values
in [0, 1] and returns display encoded values, which are already in roughly a 2.2 gamma space rather than
linear light

Next it undoes the AgX working space transformation and linearizes the result with an exponent of 2.2, which
is the display the AgX curve was designed for. Returning linear light lets the vignette and the sRGB encode
below behave correctly
*/
vec3 GetToneMapperValue(vec3 Color) {
    const mat3 AgxInputMatrix = mat3(
        0.842479062253094, 0.0423282422610123, 0.0423756549057051,
        0.0784335999999992, 0.878468636469772, 0.0784336,
        0.0792237451477643, 0.0791661274605434, 0.879142973793104
    );
    const mat3 AgxOutputMatrix = mat3(
        1.19687900512017, -0.0528968517574562, -0.0529716355144438,
        -0.0980208811401368, 1.15190312990417, -0.0980434501171241,
        -0.0990297440797205, -0.0989611768448433, 1.15107367264116
    );

    const float AgxMinimumStops = -12.47393;
    const float AgxMaximumStops = 4.026069;
    Color = (clamp(log2(max(AgxInputMatrix * Color, 1e-10)), AgxMinimumStops, AgxMaximumStops) - AgxMinimumStops) /
        (AgxMaximumStops - AgxMinimumStops);

    vec3 ColorSquared = pow(Color, vec3(2.0));
    vec3 ColorFourth = pow(ColorSquared, vec3(2.0));
    Color = 15.5 * ColorFourth * ColorSquared - 40.14 * ColorFourth * Color + 31.96 * ColorFourth -
        6.868 * ColorSquared * Color + 0.4298 * ColorSquared + 0.1191 * Color - 0.00232;

    return pow(clamp(AgxOutputMatrix * Color, 0.0, 1.0), vec3(2.2));
}
 
void main() {
    vec2 FragmentCoordinate = gl_FragCoord.xy / vec2(textureSize(FragmentColorTexture, 0));
    vec4 FragmentColorIn = texture(FragmentColorTexture, FragmentCoordinate);
    
    vec3 FragmentColor = FragmentColorIn.rgb;

    // Apply a background of glowing waves
    if (FragmentColorIn.a == 0.0) {
        FragmentColor += vec3(0.03, 0.03, 0.03) + GetBackgroundWavesValue(FragmentCoordinate);
    }
    
    // Apply exposure (in stops) each +1.0 doubles brightness, while each -1.0 halves it
    FragmentColor *= pow(2.0, 0.0);

    // Apply AgX to map HDR values to LDR
    FragmentColor = GetToneMapperValue(FragmentColor);

    // Convert linear color to approximate sRGB for display
    FragmentColor = mix(FragmentColor * 12.92, pow(FragmentColor, vec3(1.0 / 2.4)) * 1.055 - 0.055,
        step(0.0031308, FragmentColor));

    FragmentColorOut = vec4(FragmentColor, 1.0);
}
