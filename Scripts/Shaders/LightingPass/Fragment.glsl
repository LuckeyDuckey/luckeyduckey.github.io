#version 300 es

precision highp float;

out vec4 FragmentColorOut;

struct FragmentData {
    vec2 Coordinate;
    vec3 Position;
    vec3 Normal;
    vec3 Color;
    float Roughness;
    float Metallicness;
    vec2 Resolution;
};

struct CameraData {
    vec3 Position;
    vec3 Forward;
    vec3 Up;
    vec3 Right;
    mat4 ProjectionMatrix;
};

struct LightData {
    vec3 Position;
    vec3 Color;
    float Multiplier;
    float Size;
    mat4 ProjectionMatrix;
    mat4 ViewMatrix;
};

uniform sampler2D FragmentPositionTexture;
uniform sampler2D FragmentNormalTexture;
uniform sampler2D FragmentColorTexture;
uniform sampler2D FragmentEmissionTexture;

uniform mat4 CameraProjectionMatrix;
uniform mat4 CameraTransformMatrix;

uniform LightData Lights[3];
uniform sampler2D LightsShadowMaps[3];

const float Pi = 3.14159265359;

float ApproximateInverseCosine(float Value) {
    // Only valid for values above 0.0
    return sqrt(1.0 - Value) * (1.5707963 - 0.1565830 * Value);
}

float InterleavedGradientDistribution(vec2 SampleCoordinate) {
    return fract(52.9829189 * fract(dot(SampleCoordinate, vec2(0.06711056, 0.00583715))));
}

vec2 VogelDiskDistribution(float SampleIndex, float SampleCount, float SampleRotation) {
    float SampleAngle = SampleIndex * 2.39996323 + SampleRotation;
    float SampleRadius = sqrt((SampleIndex + 0.5) / SampleCount);
    return vec2(cos(SampleAngle), sin(SampleAngle)) * SampleRadius;
}

/*
Point-light illumination using an inverse-square attenuation model and a Cook-Torrance PBR BRDF. A
microfacet BRDF was chosen over simpler diffuse / specular models because it provides a more physically
plausible response across different roughness and metallicness values while still being inexpensive
enough for this project. The BRDF combines GGX specular reflection, Schlick Fresnel and geometry terms
with Burley diffuse, with metallic surfaces using their base colour as the specular reflectance and
contributing no diffuse light

Each light is evaluated as "BRDF * N·L * InverseSquareAttenuation * ShadowVisibility * LightColour" the N·L
term accounts for the projected area of the surface receiving the light, while inverse-square attenuation
provides the expected reduction in irradiance with distance. Point lights were chosen because the scene
only requires local lights, avoiding the additional complexity of directional or other light types

Shadow maps are used rather than screen-space shadows because they can represent occlusion from
geometry that is outside the current view and therefore remain independent of the camera's
visibility. Basic shadow mapping would produce a binary shadow, so PCSS is used to approximate soft
shadows by first searching for nearby blockers and then using their average depth to determine the
size of a penumbra. Vogel disk sampling with per-fragment rotation distributes these samples while
keeping the number of samples relatively low
*/
float GetShadowValue(FragmentData Fragment, LightData Light, sampler2D LightShadowMap) {
    vec3 LightShadowMapPosition = (Light.ViewMatrix * vec4(Fragment.Position, 1.0)).xyz;
    vec3 LightShadowMapNormal = mat3(Light.ViewMatrix) * Fragment.Normal;
    float LightShadowMapDepth = -LightShadowMapPosition.z;
    float LightShadowMapBias = 0.015;

    float LightShadowMapNormalPositionCosine = dot(LightShadowMapNormal, LightShadowMapPosition);
    vec4 LightShadowMapPositionProjected = Light.ProjectionMatrix * vec4(LightShadowMapPosition, 1.0);
    vec3 LightShadowMapCoordinate = LightShadowMapPositionProjected.xyz / LightShadowMapPositionProjected.w * 0.5 + 0.5;
    vec2 LightShadowMapResolution = vec2(textureSize(LightShadowMap, 0));

    if (
        LightShadowMapCoordinate.x < 0.0 || LightShadowMapCoordinate.x > 1.0 ||
        LightShadowMapCoordinate.y < 0.0 || LightShadowMapCoordinate.y > 1.0 ||
        LightShadowMapCoordinate.z < 0.0 || LightShadowMapCoordinate.z > 1.0
    ) {
        return 0.0;
    }

    const float OcclussionSampleCount = 8.0;
    float OcclussionSampleNoise = InterleavedGradientDistribution(gl_FragCoord.xy + 25.0) * 2.0 * Pi;
    float OcclussionSampleRadius = Light.Size * (LightShadowMapDepth - Light.ProjectionMatrix[3][2] / (Light.ProjectionMatrix[2][2] - 1.0)) / LightShadowMapDepth;

    float OcclussionTotalValue = 0.0;
    float OcclussionTotalCount = 0.0;
    for (float OcclussionSampleIndex = 0.0; OcclussionSampleIndex < OcclussionSampleCount; OcclussionSampleIndex++) {
        vec2 OcclussionSampleCoordinate = LightShadowMapCoordinate.xy +
            VogelDiskDistribution(OcclussionSampleIndex, OcclussionSampleCount, OcclussionSampleNoise) * OcclussionSampleRadius;
        float OcclussionSampleDepth = texture(LightShadowMap, OcclussionSampleCoordinate).r;

        vec2 OcclussionTexelCoordinate = ((floor(OcclussionSampleCoordinate * LightShadowMapResolution) + 0.5) / LightShadowMapResolution) * 2.0 - 1.0;
        float OcclussionTexelDepth = clamp(LightShadowMapNormalPositionCosine / min(dot(LightShadowMapNormal, vec3(OcclussionTexelCoordinate /
            vec2(Light.ProjectionMatrix[0][0], Light.ProjectionMatrix[1][1]), -1.0)), -0.0001), LightShadowMapDepth * 0.5, LightShadowMapDepth * 2.0) - LightShadowMapBias;

        if (OcclussionTexelDepth > OcclussionSampleDepth) {
            OcclussionTotalValue += OcclussionSampleDepth;
            OcclussionTotalCount++;
        }
    }
    float OcclussionAverageValue = OcclussionTotalValue / max(OcclussionTotalCount, 1.0);

    if (OcclussionTotalCount == 0.0) {
        return 1.0;
    }

    const float PenumbraSampleCount = 16.0;
    float PenumbraSampleNoise = InterleavedGradientDistribution(gl_FragCoord.xy - 25.0) * 2.0 * Pi;
    float PenumbraSampleRadius = clamp(Light.Size * (LightShadowMapDepth - OcclussionAverageValue) / OcclussionAverageValue, 0.0001, 0.05);

    float PenumbraTotalValue = 0.0;
    float PenumbraTotalCount = PenumbraSampleCount;
    for (float PenumbraSampleIndex = 0.0; PenumbraSampleIndex < PenumbraSampleCount; PenumbraSampleIndex++) {
        vec2 PenumbraSampleCoordinate = LightShadowMapCoordinate.xy +
            VogelDiskDistribution(PenumbraSampleIndex, PenumbraSampleCount, PenumbraSampleNoise) * PenumbraSampleRadius;
        float PenumbraSampleDepth = texture(LightShadowMap, PenumbraSampleCoordinate).r;

        vec2 PenumbraTexelCoordinate = ((floor(PenumbraSampleCoordinate * LightShadowMapResolution) + 0.5) / LightShadowMapResolution) * 2.0 - 1.0;
        float PenumbraTexelDepth = clamp(LightShadowMapNormalPositionCosine / min(dot(LightShadowMapNormal, vec3(PenumbraTexelCoordinate /
            vec2(Light.ProjectionMatrix[0][0], Light.ProjectionMatrix[1][1]), -1.0)), -0.0001), LightShadowMapDepth * 0.5, LightShadowMapDepth * 2.0) - LightShadowMapBias;

        if (PenumbraTexelDepth < PenumbraSampleDepth) {
            PenumbraTotalValue += 1.0;
        }
    }
    float PenumbraAverageValue = PenumbraTotalValue / PenumbraTotalCount;

    return PenumbraAverageValue;
}

vec3 GetBidirectionalReflectanceDistributionFunctionValue(FragmentData Fragment, CameraData Camera, LightData Light) {
    vec3 LightVector = normalize(Light.Position - Fragment.Position);
    vec3 CameraVector = normalize(Camera.Position - Fragment.Position);
    vec3 HalfwayVector = normalize(CameraVector + LightVector);

    float NormalLightCosine = max(dot(Fragment.Normal, LightVector), 0.0);
    float NormalCameraCosine = max(dot(Fragment.Normal, CameraVector), 0.0);
    float HalfwayNormalCosine = max(dot(HalfwayVector, Fragment.Normal), 0.0);
    float HalfwayCameraCosine = max(dot(HalfwayVector, CameraVector), 0.0);

    /*
    Fresnel-Schlick approximation, determines how much light is reflected specularly based on the viewing
    angle, with the metallic colour defining the base reflectance at normal incidence. As the viewing angle
    approaches grazing, the surface becomes more reflective
    */
    vec3 FresnelFactor = mix(vec3(0.04), Fragment.Color, Fragment.Metallicness);
    vec3 FresnelValue = FresnelFactor + (1.0 - FresnelFactor) * pow(1.0 - HalfwayCameraCosine, 5.0);

    /*
    Cook-Torrance specular using the Trowbridge-Reitz GGX normal distribution and Schlick-GGX geometry
    function. The normal distribution determines how the microfacet normals are distributed around the halfway
    vector, while the geometry term accounts for microfacets masking and shadowing each other
    */
    float SpecularNormalDistributionFactor = pow(Fragment.Roughness, 4.0);
    float SpecularNormalDistributionValue = SpecularNormalDistributionFactor / (Pi * pow(pow(HalfwayNormalCosine, 2.0) *
        (SpecularNormalDistributionFactor - 1.0) + 1.0, 2.0));

    float SpecularGeometryFactor = pow(Fragment.Roughness + 1.0, 2.0) / 8.0;
    float SpecularGeometryValue = NormalCameraCosine / (NormalCameraCosine * (1.0 - SpecularGeometryFactor) + SpecularGeometryFactor) *
        NormalLightCosine / (NormalLightCosine * (1.0 - SpecularGeometryFactor) + SpecularGeometryFactor);

    float SpecularValue = SpecularNormalDistributionValue * SpecularGeometryValue /
        max(4.0 * NormalCameraCosine * NormalLightCosine, 0.0001);

    /*
    Burley diffuse, unlike Lambertian diffuse, this model makes the diffuse response dependent on surface
    roughness and the grazing angles of both the incoming and outgoing light directions. This produces far more
    realistic results while still being fairly inexpensive to compute
    */
    float DiffuseFactor = 0.5 + 2.0 * Fragment.Roughness * pow(HalfwayCameraCosine, 2.0);
    vec3 DiffuseValue = Fragment.Color / Pi * (1.0 + (DiffuseFactor - 1.0) * pow(1.0 - NormalLightCosine, 5.0)) *
        (1.0 + (DiffuseFactor - 1.0) * pow(1.0 - NormalCameraCosine, 5.0)) * (1.0 - Fragment.Metallicness);

    return DiffuseValue * (1.0 - FresnelValue) + SpecularValue * FresnelValue;
}

vec3 GetLightValue(FragmentData Fragment, CameraData Camera, LightData Light, sampler2D LightShadowMap) {
    vec3 LightVector = Light.Position - Fragment.Position;
    float LightAttenuation = max(dot(Fragment.Normal, normalize(LightVector)), 0.0);
    vec3 LightColor = Light.Color * Light.Multiplier / pow(length(LightVector), 2.0);

    if (LightAttenuation <= 0.0) {
        return vec3(0.0);
    }

    return GetBidirectionalReflectanceDistributionFunctionValue(Fragment, Camera, Light) *
        GetShadowValue(Fragment, Light, LightShadowMap) * LightColor * LightAttenuation;
}

/*
Screen-space ambient occlusion using GTAO (Ground Truth Ambient Occlusion), returning a single scalar
visibility value where 1.0 is fully unoccluded. The horizon integral only has a closed-form solution for
a cosine lobe, so the result is correct for Lambertian diffuse and an approximation for anything else.
GetEnvironmentLightValue uses it for both ambient terms: the diffuse term uses it directly (with a multiple
bounce approximation), while the specular term converts it into a specular occlusion using an empirical
fit, as a correct specular-aware integral is significantly harder to solve analytically

My implementation also deviates from the standard GTAO derivation. The reference algorithm measures
horizon angles relative to the view direction, then has to explicitly clamp the resulting angle
into ±90° around the surface normal before it's plugged into the analytic arc-integral formula
Here, the horizon search instead measures angles directly relative to the projected normal. This
means the "cosine of angle from normal" is already what's being compared during horizon search, so
the ±90° bound falls out for free

Initializing the running horizon cosine to 0.0 and only ever taking a max() against sampled cosines
means it can never go negative, which keeps its acos() naturally confined to [0, π/2] with no explicit
clamping. Substituting the shifted angle back into the standard Arc(h) formula and expanding confirms
this produces the same analytic result as the classic formulation, it's a change of variables, not a
different approximation
*/
float GetAmbientOcclusionValue(FragmentData Fragment, CameraData Camera) {
    vec3 CameraVector = normalize(Camera.Position - Fragment.Position);
    float CameraDepth = dot(Fragment.Position - Camera.Position, Camera.Forward);
    float CameraAspectRatio = Fragment.Resolution.x / Fragment.Resolution.y;

    const float SliceCount = 3.0;
    const float SliceSampleCount = 12.0;
    float SliceNoise = InterleavedGradientDistribution(gl_FragCoord.xy + 50.0);
    float SliceSampleNoise = InterleavedGradientDistribution(gl_FragCoord.xy - 50.0);
    float SliceLengthWorldSpace = 1.0;
    float SliceLengthScreenSpace = SliceLengthWorldSpace * Camera.ProjectionMatrix[1][1] * 0.5 / CameraDepth;
    float SliceFallOffThreshold = 0.615;

    // Skip distant fragments by ensuring the slice is at least 3 pixels in length
    if (SliceLengthScreenSpace * Fragment.Resolution.y < 3.0) {
        return 1.0;
    }

    float AmbientOcclusion = 0.0;
    for (float SliceIndex = 0.0; SliceIndex < SliceCount; SliceIndex++) {
        float SliceAngle = (SliceIndex + SliceNoise) / SliceCount * Pi;
        vec2 SliceVector2D = vec2(cos(SliceAngle), sin(SliceAngle));
        vec3 SliceVector3D = SliceVector2D.x * Camera.Right + SliceVector2D.y * Camera.Up;

        /*
        Projects the fragments normal vector onto the slice plane via this three step process:
        1. Remove the component of the SliceVector that points along the CameraVector
        2. Get the normal of the plane formed by the SliceVector and CameraVector
        3. Remove the component of the Fragment.Normal that points outside the slice plane
        */
        vec3 SliceVectorPerpendicularToCameraVector = SliceVector3D - dot(SliceVector3D, CameraVector) * CameraVector;
        vec3 SlicePlaneNormal = normalize(cross(SliceVectorPerpendicularToCameraVector, CameraVector));
        vec3 ProjectedFragmentNormal = Fragment.Normal - SlicePlaneNormal * dot(Fragment.Normal, SlicePlaneNormal);

        float ProjectedFragmentNormalLength = length(ProjectedFragmentNormal);
        if (ProjectedFragmentNormalLength < 0.0001) {
            continue;
        }

        ProjectedFragmentNormal = normalize(ProjectedFragmentNormal);
        float ProjectedFragmentNormalAngle = sign(dot(SliceVectorPerpendicularToCameraVector, ProjectedFragmentNormal)) *
            acos(clamp(dot(ProjectedFragmentNormal, CameraVector), 0.0, 1.0));

        vec2 SliceHorizonCosines = vec2(0.0, 0.0);
        for (float SliceSampleIndex = -SliceSampleCount * 0.5; SliceSampleIndex <= SliceSampleCount * 0.5; SliceSampleIndex++) {
            vec2 SliceSampleCoordinate = Fragment.Coordinate + SliceVector2D * SliceLengthScreenSpace * sign(SliceSampleIndex) *
                pow((abs(SliceSampleIndex) + SliceSampleNoise) / SliceSampleCount, 2.0) / vec2(CameraAspectRatio, 1.0);

            if (
                SliceSampleIndex == 0.0 ||
                SliceSampleCoordinate.x < 0.0 || SliceSampleCoordinate.x > 1.0 ||
                SliceSampleCoordinate.y < 0.0 || SliceSampleCoordinate.y > 1.0
            ) {
                continue;
            }

            vec4 SliceSamplePosition = texture(FragmentPositionTexture, SliceSampleCoordinate);

            if (SliceSamplePosition.a == 0.0) {
                continue;
            }

            vec3 SliceSampleVector = SliceSamplePosition.xyz - Fragment.Position;
            float SliceSampleDistace = length(SliceSampleVector);
            float SliceSampleWeight = 1.0 - smoothstep(SliceLengthWorldSpace * 0.5 * SliceFallOffThreshold, SliceLengthWorldSpace * 0.5, SliceSampleDistace);

            if (SliceSampleDistace < 0.0001) {
                continue;
            }

            int SliceHorizonIndex = SliceSampleIndex < 0.0 ? 0 : 1;
            SliceHorizonCosines[SliceHorizonIndex] = max(
                SliceHorizonCosines[SliceHorizonIndex],
                dot(SliceSampleVector / SliceSampleDistace, ProjectedFragmentNormal) * SliceSampleWeight
            );
        }

        vec2 SliceHorizonAngles = vec2(-ApproximateInverseCosine(SliceHorizonCosines.x), ApproximateInverseCosine(SliceHorizonCosines.y));
        AmbientOcclusion += mix(ProjectedFragmentNormalLength, 1.0, 0.0) * dot(
            (SliceHorizonAngles + ProjectedFragmentNormalAngle) * sin(ProjectedFragmentNormalAngle) +
                sin(SliceHorizonAngles + ProjectedFragmentNormalAngle) * sin(SliceHorizonAngles),
            vec2(0.5)
        );
    }

    return pow(clamp(AmbientOcclusion / SliceCount, 0.0, 1.0), 2.0);
}

vec3 GetEnvironmentLightValue(FragmentData Fragment, CameraData Camera) {
    const vec3 EnvironmentColorBottom = vec3(0.3, 0.3, 0.345);
    const vec3 EnvironmentColorTop = vec3(0.6, 0.6, 0.69);

    vec3 CameraVector = normalize(Camera.Position - Fragment.Position);
    vec3 ReflectionVector = reflect(-CameraVector, Fragment.Normal);
    float NormalCameraCosine = max(dot(Fragment.Normal, CameraVector), 0.0);

    /*
    GTAO ambient occlusion with a multiple bounce approximation. Single bounce occlusion assumes
    light that hits an occluder is lost, but in reality some of it bounces back onto the surface
    which brightens occluded areas, particularly on lighter surfaces
    */
    float AmbientOcclusionSingleBounce = GetAmbientOcclusionValue(Fragment, Camera);
    vec3 AmbientOcclusionMultipleBounce =
        (2.0404 * Fragment.Color - 0.3324) * pow(AmbientOcclusionSingleBounce, 3.0) +
        (-4.7951 * Fragment.Color + 0.6417) * pow(AmbientOcclusionSingleBounce, 2.0) +
        (2.7552 * Fragment.Color + 0.6903) * AmbientOcclusionSingleBounce;

    /*
    Roughness-aware Fresnel (Lagarde). Ambient light arrives from every direction so there is no single
    halfway vector, which rules out the regular Fresnel-Schlick equation. The max() limits how reflective
    rough surfaces become at grazing angles, as plain Schlick would make them unrealistically mirror like
    */
    vec3 FresnelFactor = mix(vec3(0.04), Fragment.Color, Fragment.Metallicness);
    vec3 FresnelValue = FresnelFactor + (max(vec3(1.0 - Fragment.Roughness), FresnelFactor) - FresnelFactor) * pow(1.0 - NormalCameraCosine, 5.0);

    /*
    Environment specular, the gradient sampled along the reflection vector, multiplied by a specular
    occlusion term. The occlusion is an empirical approximation from Lagarde and de Rousiers' Moving Frostbite
    to PBR (2014), not derived from a specular aware integral. It just behaves sensibly at the extremes
    */
    vec3 SpecularValue = mix(EnvironmentColorBottom, EnvironmentColorTop, ReflectionVector.y * 0.5 + 0.5) *
        clamp(pow(NormalCameraCosine + AmbientOcclusionSingleBounce, exp2(-16.0 * Fragment.Roughness - 1.0)) - 1.0 + AmbientOcclusionSingleBounce, 0.0, 1.0);

    /*
    Lambertian diffuse using the gradient sampled along the normal, occluded by the larger of the single
    and multiple bounce AO. Metals have no diffuse, so it is scaled by (1 - Metallicness) typical PRB stuff
    */
    vec3 DiffuseValue = mix(EnvironmentColorBottom, EnvironmentColorTop, Fragment.Normal.y * 0.5 + 0.5) * Fragment.Color *
        (1.0 - Fragment.Metallicness) * max(vec3(AmbientOcclusionSingleBounce), AmbientOcclusionMultipleBounce);

    return DiffuseValue * (1.0 - FresnelValue) + SpecularValue * FresnelValue;
}

/*
Emission with a small single pass bloom. The emission texture is sampled at the fragment and then blurred
with a Vogel disk of samples, weighted by a Gaussian falloff. A single pass was chosen over a separable
multi-pass blur because the bloom only needs to be a few pixels wide and only applies to emission, so the
extra passes are not worth it
*/
vec3 GetEmissionLightValue(FragmentData Fragment) {
    float BloomSampleCount = 16.0;
    float BloomSampleNoise = InterleavedGradientDistribution(gl_FragCoord.xy + 75.0) * 2.0 * Pi;
    vec2 BloomRadius = 0.005 / vec2(Fragment.Resolution.x / Fragment.Resolution.y, 1.0);

    vec3 BloomTotalValue = vec3(0.0);
    float BloomTotalWeight = 0.0;
    for (float BloomSampleIndex = 0.0; BloomSampleIndex < BloomSampleCount; BloomSampleIndex++) {
        vec2 BloomSampleOffset = VogelDiskDistribution(BloomSampleIndex, BloomSampleCount, BloomSampleNoise);
        vec2 BloomSampleCoordinate = Fragment.Coordinate + BloomSampleOffset * BloomRadius;
        float BloomSampleWeight = exp(-3.0 * dot(BloomSampleOffset, BloomSampleOffset));

        BloomTotalValue += texture(FragmentEmissionTexture, BloomSampleCoordinate).rgb * BloomSampleWeight;
        BloomTotalWeight += BloomSampleWeight;
    }

    const float BloomMultiplier = 0.75;
    const float EmissionMultiplier = 100.0;

    vec3 BloomValue = BloomTotalValue / max(BloomTotalWeight, 1.0);
    vec3 EmissionValue = texture(FragmentEmissionTexture, Fragment.Coordinate).rgb;

    return EmissionValue * EmissionMultiplier + BloomValue * BloomMultiplier;
}

void main() {
    vec2 FragmentResolution = vec2(textureSize(FragmentColorTexture, 0));
    vec2 FragmentCoordinate = gl_FragCoord.xy / FragmentResolution;
    vec4 FragmentPositionIn = texture(FragmentPositionTexture, FragmentCoordinate);
    vec4 FragmentNormalIn = texture(FragmentNormalTexture, FragmentCoordinate);
    vec4 FragmentColorIn = texture(FragmentColorTexture, FragmentCoordinate);

    FragmentData Fragment = FragmentData(
        FragmentCoordinate,
        FragmentPositionIn.xyz,
        FragmentNormalIn.xyz,
        FragmentColorIn.rgb,
        FragmentNormalIn.a,
        FragmentColorIn.a,
        FragmentResolution
    );

    CameraData Camera = CameraData(
        CameraTransformMatrix[3].xyz,
        normalize(-CameraTransformMatrix[2].xyz),
        normalize(CameraTransformMatrix[1].xyz),
        normalize(CameraTransformMatrix[0].xyz),
        CameraProjectionMatrix
    );

    // This is the simplest way to preview the shadow map restults
    // FragmentColorOut = vec4(texture(LightsShadowMaps[2], FragmentCoordinate).r) * 1.0;
    // return;

    if (FragmentPositionIn.a == 0.0) {
        FragmentColorOut = vec4(0.0, 0.0, 0.0, 0.0);
        return;
    }
    
    vec3 FragmentColor = vec3(0.0, 0.0, 0.0);
    FragmentColor += GetEmissionLightValue(Fragment);
    FragmentColor += GetEnvironmentLightValue(Fragment, Camera);

    // We have to call each light manually (rather than in a loop) due to restrictions with arrays of samplers
    FragmentColor += GetLightValue(Fragment, Camera, Lights[0], LightsShadowMaps[0]);
    FragmentColor += GetLightValue(Fragment, Camera, Lights[1], LightsShadowMaps[1]);
    FragmentColor += GetLightValue(Fragment, Camera, Lights[2], LightsShadowMaps[2]);

    FragmentColorOut = vec4(FragmentColor, 1.0);
}
