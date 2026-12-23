# Personal Website

![HTML5-CSS3](https://img.shields.io/badge/HTML5-CSS3-blue) ![JavaScript-WebGL2](https://img.shields.io/badge/JavaScript_(ES6)-WebGL2-red)

This is my personal website and software development portfolio. It has two components, a modern portfolio layout with an interactive retro side (a 3D rendered computer whose screen presents the same information as the modern side). The site is built from scratch with HTML, CSS, JavaScript, and WebGL2, without any third party libraries or frameworks. You can visit the website [here](https://luckeyduckey.github.io/) (ideally on a desktop with a horizontal screen), be sure to use the small arrow in the center of the site to switch to the retro view

![Banner](Data/Banner.png)

## Usage

To run the site locally, clone the repository and start a simple HTTP server from the project directory. For example, with Python3 follow these steps:

1. Clone the repository:
   ```bash
   git clone https://github.com/LuckeyDuckey/luckeyduckey.github.io.git
   ```

2. Start the server:
   ```bash
   cd luckeyduckey.github.io
   python -m http.server 8000
   ```

3. Open [http://localhost:8000](http://localhost:8000) in your browser.

The site loads its shaders, 3D models, and material data at runtime, so it needs to be served over HTTP. Attempting to open the `index.html` file directly will stop the browser from loading those resources, and thereby break the site. Python is just a convenient way to serve the files locally, but any static HTTP server will work

## Technical Details

For details on my implementations, see the shader files. I've included extensive comments explaining each rendering technique, the approach I took, and any modifications I made to the original algorithms

### Deferred Rendering

The retro scene uses a deferred rendering pipeline. A geometry pass writes each visible surface's position, normal, material color, roughness, metallic value, and emission into multiple G-buffer textures. A later lighting pass reads these buffers to calculate the scene lighting, keeping geometry rendering separate from lighting calculations

Learn more: [Deferred Shading fundamentals (LearnOpenGL)](https://learnopengl.com/Advanced-Lighting/Deferred-Shading)

### Ground Truth Ambient Occlusion (GTAO)

Ambient occlusion is estimated in screen space using GTAO. For each surface, the shader searches for nearby geometry along screen space slices and integrates the visible horizon to estimate how much ambient light reaches it. The result contributes to diffuse and specular ambient lighting, with an additional multiple bounce approximation to retain light in occluded areas

Learn more: [GTAO paper (ACTIVISION)](https://www.activision.com/cdn/research/PracticalRealtimeStrategiesTRfinal.pdf) | [SSAO fundamentals (LearnOpenGL)](https://learnopengl.com/Advanced-Lighting/SSAO)

### Shadow Maps and Percentage Closer Soft Shadows (PCSS)

Each light renders a shadow map from its own point of view, the lighting pass then uses PCSS to sample those maps. PCSS first samples for nearby blockers, then uses their average depth to estimate the penumbra size and filters the shadow with a second set of samples. This produces softer, more natural shadow edges than a single hard shadow map sample

Learn more: [PCSS paper (NVIDIA)](https://developer.download.nvidia.com/shaderlibrary/docs/shadow_PCSS.pdf) | [Shadow Mapping fundamentals (LearnOpenGL)](https://learnopengl.com/Advanced-Lighting/Shadows/Shadow-Mapping)

### Physically Based Lighting

For the (direct) lighting model model I used a Cook-Torrance microfacet BRDF, with GGX for the specular distribution, Schlick approximations for Fresnel and geometry, and Burley diffuse. Roughness and metallic material values control the surface appearance and point lights use the inverse square law for attenuation. Furthermore the ambient lighting uses a gradient environment with roughness aware specular occlusion

Learn more: [PBR fundamentals (LearnOpenGL)](https://learnopengl.com/PBR/Theory)

### Post Processing and Fast Aproximate Anti Aliasing (FXAA)

The final part of the rendering pipeline is a post processing shader. This draws animated waves behind the computer, applies AgX tone mapping to the HDR result, and gamma corrects the output for display. A final simplified FXAA pass smooths edges using nearby luminance samples

Learn more: [FXAA paper (NVIDIA)](https://developer.download.nvidia.com/assets/gamedev/files/sdk/11/FXAA_WhitePaper.pdf) | [HDR fundamentals (LearnOpenGL)](https://learnopengl.com/Advanced-Lighting/HDR)

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
